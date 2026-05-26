import { createClient, corsHeaders } from "jsr:@supabase/supabase-js@2";
import { z } from "npm:zod@3.23.8";

const BodySchema = z.object({
  full_name: z.string().trim().min(1).max(100),
  email: z.string().trim().email().max(255),
  phone: z.string().trim().max(30).optional().default(""),
  password: z.string().min(8).max(72),
  event_type: z.string().trim().min(1).max(80),
  event_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  guest_count: z.number().int().positive().max(600),
  title: z.string().trim().max(160).optional(),
  notes: z.string().trim().max(2000).optional().default(""),
});

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
    const ANON = Deno.env.get("SUPABASE_PUBLISHABLE_KEY") ?? Deno.env.get("SUPABASE_ANON_KEY")!;
    const SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    // Verify caller is an authenticated owner
    const authHeader = req.headers.get("Authorization") ?? "";
    const userClient = createClient(SUPABASE_URL, ANON, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userRes, error: userErr } = await userClient.auth.getUser();
    if (userErr || !userRes.user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const admin = createClient(SUPABASE_URL, SERVICE);
    const { data: isOwner } = await admin.rpc("has_role", {
      _user_id: userRes.user.id, _role: "owner",
    });
    if (!isOwner) {
      return new Response(JSON.stringify({ error: "Forbidden" }), {
        status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = await req.json();
    const parsed = BodySchema.safeParse(body);
    if (!parsed.success) {
      return new Response(JSON.stringify({ error: parsed.error.flatten() }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const d = parsed.data;

    // Look up existing user by email
    let guestId: string | null = null;
    const { data: list } = await admin.auth.admin.listUsers();
    const existing = list?.users?.find((u) => u.email?.toLowerCase() === d.email.toLowerCase());

    if (existing) {
      guestId = existing.id;
      // Update password so the owner-set credential works
      await admin.auth.admin.updateUserById(existing.id, { password: d.password });
    } else {
      const { data: created, error: createErr } = await admin.auth.admin.createUser({
        email: d.email,
        password: d.password,
        email_confirm: true,
        user_metadata: { full_name: d.full_name, phone: d.phone },
      });
      if (createErr || !created.user) {
        return new Response(JSON.stringify({ error: createErr?.message ?? "Failed to create user" }), {
          status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      guestId = created.user.id;
    }

    // Make sure the profile is up to date (handle_new_user trigger creates it on insert)
    await admin.from("profiles").update({
      full_name: d.full_name,
      phone: d.phone || null,
    }).eq("id", guestId);

    // Create the event
    const { data: ev, error: evErr } = await admin.from("events").insert({
      customer_id: guestId,
      title: d.title?.trim() || `${d.event_type} — ${d.full_name}`,
      event_type: d.event_type,
      event_date: d.event_date,
      guest_count: d.guest_count,
      notes: d.notes || null,
      created_by: userRes.user.id,
      status: "booking_confirmed",
    }).select().single();

    if (evErr) {
      return new Response(JSON.stringify({ error: evErr.message }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ ok: true, event: ev, guest_id: guestId }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: (e as Error).message }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
