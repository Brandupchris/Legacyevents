import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/hooks/use-toast";

const schema = z.object({
  password: z.string().min(8, "Min 8 characters").max(72),
});

const ResetPassword = () => {
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    // Supabase parses the recovery token from the URL hash and emits PASSWORD_RECOVERY.
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY" || event === "SIGNED_IN") {
        setReady(true);
      }
    });
    // If the user lands here with an active session already, allow update.
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) setReady(true);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const parsed = schema.safeParse({ password: form.get("password") });
    if (!parsed.success) {
      toast({ title: "Invalid input", description: parsed.error.errors[0].message, variant: "destructive" });
      return;
    }
    setSubmitting(true);
    const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
    setSubmitting(false);
    if (error) {
      toast({ title: "Reset failed", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Password updated", description: "You're signed in." });
      navigate("/auth", { replace: true });
    }
  };

  return (
    <main className="min-h-screen bg-canvas py-10 px-4">
      <div className="container max-w-md">
        <Link to="/start" className="group inline-flex items-center gap-2 text-ink/60 hover:text-ink transition-colors mb-10">
          <ArrowLeft size={18} className="group-hover:-translate-x-1 transition-transform" />
          <span className="eyebrow">Back to start</span>
        </Link>

        <h1 className="text-4xl md:text-5xl text-ink mb-2 font-sans">Set a new password</h1>
        <p className="text-ink/65 mb-10">Choose a new password for your account.</p>

        {!ready ? (
          <p className="text-ink/65 text-sm">
            Waiting for the secure reset link… If you didn't arrive here from your email, request a new link from the sign-in page.
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="new-password">New password</Label>
              <Input id="new-password" name="password" type="password" required minLength={8} />
            </div>
            <Button type="submit" disabled={submitting} className="w-full">
              {submitting ? "Updating…" : "Update password"}
            </Button>
          </form>
        )}
      </div>
    </main>
  );
};

export default ResetPassword;
