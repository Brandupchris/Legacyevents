import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Eye, EyeOff } from "lucide-react";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "@/hooks/use-toast";

const signupSchema = z.object({
  email: z.string().trim().email("Invalid email").max(255),
  password: z.string().min(8, "Min 8 characters").max(72),
  full_name: z.string().trim().min(1, "Required").max(100),
  phone: z.string().trim().min(1, "Required").max(30),
  company: z.string().trim().max(100).optional(),
  address: z.string().trim().max(255).optional(),
  event_preferences: z.string().trim().max(500).optional(),
  invite_code: z.string().trim().max(64).optional(),
});

const loginSchema = z.object({
  email: z.string().trim().email("Invalid email"),
  password: z.string().min(1, "Required"),
});

const Auth = () => {
  const navigate = useNavigate();
  const { user, role, loading } = useAuth();
  const [submitting, setSubmitting] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [showLoginPw, setShowLoginPw] = useState(false);
  const [showSignupPw, setShowSignupPw] = useState(false);

  useEffect(() => {
    if (!loading && user) {
      navigate(role === "owner" ? "/owner" : "/dashboard", { replace: true });
    }
  }, [user, role, loading, navigate]);

  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const parsed = loginSchema.safeParse({ email: form.get("email"), password: form.get("password") });
    if (!parsed.success) {
      toast({ title: "Invalid input", description: parsed.error.errors[0].message, variant: "destructive" });
      return;
    }
    setSubmitting(true);
    const { error } = await supabase.auth.signInWithPassword({ email: parsed.data.email, password: parsed.data.password });
    setSubmitting(false);
    if (error) {
      toast({ title: "Login failed", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Welcome back" });
    }
  };

  const handleForgotPassword = async () => {
    const emailInput = document.getElementById("login-email") as HTMLInputElement | null;
    const email = emailInput?.value?.trim() ?? "";
    const parsed = z.string().email().safeParse(email);
    if (!parsed.success) {
      toast({ title: "Enter your email", description: "Type your email above, then click Forgot password.", variant: "destructive" });
      return;
    }
    setResetting(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setResetting(false);
    if (error) {
      toast({ title: "Couldn't send reset email", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Check your inbox", description: "We sent you a password reset link." });
    }
  };

  const handleSignup = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const raw = Object.fromEntries(form.entries());
    const parsed = signupSchema.safeParse(raw);
    if (!parsed.success) {
      toast({ title: "Invalid input", description: parsed.error.errors[0].message, variant: "destructive" });
      return;
    }
    setSubmitting(true);
    const { email, password, invite_code, ...meta } = parsed.data;
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/`,
        data: { ...meta, invite_code: invite_code || "" },
      },
    });
    setSubmitting(false);
    if (error) {
      toast({ title: "Signup failed", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Account created", description: "You can sign in now." });
    }
  };

  return (
    <main className="min-h-screen bg-canvas py-10 px-4">
      <div className="container max-w-xl">
        <Link to="/start" className="group inline-flex items-center gap-2 text-ink/60 hover:text-ink transition-colors mb-10">
          <ArrowLeft size={18} className="group-hover:-translate-x-1 transition-transform" />
          <span className="eyebrow">Back</span>
        </Link>

        <h1 className="text-4xl md:text-5xl text-ink mb-2 font-sans">Your account</h1>
        <p className="text-ink/65 mb-10">Track your event journey or manage your venue.</p>

        <Tabs defaultValue="login" className="w-full">
          <TabsList className="grid w-full grid-cols-2 mb-8">
            <TabsTrigger value="login">Sign in</TabsTrigger>
            <TabsTrigger value="signup">Create account</TabsTrigger>
          </TabsList>

          <TabsContent value="login">
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <Label htmlFor="login-email">Email</Label>
                <Input id="login-email" name="email" type="email" required />
              </div>
              <div>
                <Label htmlFor="login-password">Password</Label>
                <div className="relative">
                  <Input
                    id="login-password"
                    name="password"
                    type={showLoginPw ? "text" : "password"}
                    required
                    className="pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPw((v) => !v)}
                    aria-label={showLoginPw ? "Hide password" : "Show password"}
                    className="absolute inset-y-0 right-0 flex items-center px-3 text-ink/50 hover:text-ink transition-colors"
                  >
                    {showLoginPw ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>
              <Button type="submit" disabled={submitting} className="w-full">
                {submitting ? "Signing in…" : "Sign in"}
              </Button>
              <button
                type="button"
                onClick={handleForgotPassword}
                disabled={resetting}
                className="text-sm text-ink/60 hover:text-ink underline underline-offset-4 transition-colors disabled:opacity-50"
              >
                {resetting ? "Sending reset link…" : "Forgot password?"}
              </button>
            </form>
          </TabsContent>

          <TabsContent value="signup">
            <form onSubmit={handleSignup} className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="su-name">Full name *</Label>
                  <Input id="su-name" name="full_name" required maxLength={100} />
                </div>
                <div>
                  <Label htmlFor="su-phone">Phone *</Label>
                  <Input id="su-phone" name="phone" required maxLength={30} />
                </div>
              </div>
              <div>
                <Label htmlFor="su-email">Email *</Label>
                <Input id="su-email" name="email" type="email" required />
              </div>
              <div>
                <Label htmlFor="su-password">Password *</Label>
                <div className="relative">
                  <Input
                    id="su-password"
                    name="password"
                    type={showSignupPw ? "text" : "password"}
                    required
                    minLength={8}
                    className="pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowSignupPw((v) => !v)}
                    aria-label={showSignupPw ? "Hide password" : "Show password"}
                    className="absolute inset-y-0 right-0 flex items-center px-3 text-ink/50 hover:text-ink transition-colors"
                  >
                    {showSignupPw ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>
              <div>
                <Label htmlFor="su-invite">Owner invite code (optional)</Label>
                <Input id="su-invite" name="invite_code" maxLength={64} placeholder="Leave blank for customer account" />
              </div>
              <Button type="submit" disabled={submitting} className="w-full">
                {submitting ? "Creating…" : "Create account"}
              </Button>
            </form>
          </TabsContent>
        </Tabs>
      </div>
    </main>
  );
};

export default Auth;
