import { useEffect, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { Loader2, Sparkles, Eye, EyeOff, MailCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export const Route = createFileRoute("/auth")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Вход — Karine CRM для лешмейкера" },
      {
        name: "description",
        content: "Войдите в CRM для лешмейкера и бровиста: записи, клиенты, график и аналитика.",
      },
      { property: "og:title", content: "Вход — Karine CRM для лешмейкера" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      {
        property: "og:description",
        content: "CRM для мастера: записи с проверкой конфликтов, клиенты, календарь и аналитика.",
      },
    ],
  }),
  component: AuthPage,
});

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function translateAuthError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes("already registered") || lower.includes("user already exists")) {
    return "Пользователь с таким email уже зарегистрирован";
  }
  if (lower.includes("invalid email") || lower.includes("unable to validate email")) {
    return "Некорректный формат email";
  }
  if (lower.includes("password") && lower.includes("6")) {
    return "Пароль должен содержать не менее 6 символов";
  }
  if (
    lower.includes("weak_password") ||
    lower.includes("easy to guess") ||
    lower.includes("leaked") ||
    lower.includes("pwned") ||
    lower.includes("weak") ||
    lower.includes("password should") ||
    lower.includes("lowercase") ||
    lower.includes("uppercase") ||
    lower.includes("digit") ||
    lower.includes("symbol")
  ) {
    return "Пароль слишком простой или не соответствует требованиям безопасности сервера. Попробуйте другой пароль (например, добавьте заглавную букву или спецсимвол) или отключите проверку слабых паролей в настройках Supabase Auth.";
  }
  if (lower.includes("invalid login credentials")) {
    return "Неверный email или пароль";
  }
  if (lower.includes("email not confirmed")) {
    return "Email не подтверждён";
  }
  if (lower.includes("rate limit") || lower.includes("too many requests")) {
    return "Слишком много попыток. Попробуйте позже";
  }
  if (lower.includes("signup is disabled")) {
    return "Регистрация временно отключена";
  }
  return "Ошибка авторизации. Проверьте введённые данные и попробуйте снова";
}

function AuthPage() {
  const navigate = useNavigate();
  const [tab, setTab] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate({ to: "/dashboard", replace: true });
    });
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (session && (event === "SIGNED_IN" || event === "INITIAL_SESSION")) {
        navigate({ to: "/dashboard", replace: true });
      }
    });
    return () => sub.subscription.unsubscribe();
  }, [navigate]);

  const signIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setLoading(false);
    if (error) {
      toast.error("Не удалось войти", { description: translateAuthError(error.message) });
      return;
    }
    toast.success("Добро пожаловать!");
  };

  const signUp = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName) {
      toast.error("Не удалось создать аккаунт", { description: "Укажите, как Вас зовут" });
      return;
    }
    if (!EMAIL_RE.test(trimmedEmail)) {
      const msg = "Введите корректный email";
      setEmailError(msg);
      toast.error("Не удалось создать аккаунт", { description: msg });
      return;
    }
    if (password.length < 6) {
      toast.error("Не удалось создать аккаунт", {
        description: "Пароль должен содержать не менее 6 символов",
      });
      return;
    }

    setLoading(true);
    const { data, error } = await supabase.auth.signUp({
      email: trimmedEmail,
      password,
      options: {
        emailRedirectTo: window.location.origin,
        data: { full_name: trimmedName },
      },
    });
    setLoading(false);
    if (error) {
      toast.error("Не удалось создать аккаунт", { description: translateAuthError(error.message) });
      return;
    }
    if (data.session) {
      toast.success("Аккаунт создан!");
      navigate({ to: "/dashboard", replace: true });
      return;
    }
    setSentTo(trimmedEmail);
    toast.success("Проверьте почту", {
      description: "Мы отправили письмо со ссылкой для подтверждения регистрации.",
    });
  };

  if (sentTo) {
    return (
      <div className="flex min-h-screen items-center justify-center p-6">
        <div className="w-full max-w-md space-y-5 rounded-2xl border bg-card p-8 text-center shadow-sm">
          <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <MailCheck className="size-6" />
          </div>
          <div className="space-y-2">
            <h1 className="font-display text-2xl font-bold">Подтвердите email</h1>
            <p className="text-sm text-muted-foreground">
              Мы отправили ссылку для подтверждения регистрации на{" "}
              <span className="font-medium text-foreground">{sentTo}</span>. Перейдите по ней,
              чтобы завершить создание аккаунта.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden flex-col justify-between bg-sidebar p-12 lg:flex">
        <div className="flex items-center gap-2">
          <div className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <Sparkles className="size-4" />
          </div>
          <span className="font-semibold">
            Karine <span className="text-primary">CRM</span>
          </span>
        </div>
        <div className="max-w-md">
          <h2 className="text-3xl font-semibold leading-tight tracking-tight">
            Записи, клиенты и график — в одном спокойном интерфейсе
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
            Проверка пересечений времени, история клиентов, напоминания и аналитика дохода.
            Создано для лешмейкеров и бровистов.
          </p>
        </div>
        <p className="text-xs text-muted-foreground">Данные защищены и видны только вам</p>
      </div>

      <div className="flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-sm">
          <h1 className="text-2xl font-semibold tracking-tight">
            {tab === "signup" ? "Регистрация" : "Вход в кабинет"}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Управляйте записями и клиентами в одном месте
          </p>

          <Tabs
            value={tab}
            onValueChange={(v) => setTab(v as "signin" | "signup")}
            className="mt-8"
          >
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="signin">Вход</TabsTrigger>
              <TabsTrigger value="signup">Регистрация</TabsTrigger>
            </TabsList>

            <TabsContent value="signin">
              <form onSubmit={signIn} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password">Пароль</Label>
                  <div className="relative">
                    <Input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      tabIndex={-1}
                    >
                      {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </button>
                  </div>
                </div>
                <Button type="submit" className="w-full" disabled={loading}>
                  {loading && <Loader2 className="mr-2 size-4 animate-spin" />}
                  Войти
                </Button>
              </form>
            </TabsContent>

            <TabsContent value="signup">
              <form onSubmit={signUp} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Как Вас зовут?</Label>
                  <Input
                    id="name"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email2">Email</Label>
                  <Input
                    id="email2"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => {
                      const val = e.target.value;
                      setEmail(val);
                      if (!val.trim()) {
                        setEmailError(null);
                      } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(val.trim())) {
                        setEmailError("Введите корректный email (например, name@example.com)");
                      } else {
                        setEmailError(null);
                      }
                    }}
                  />
                  {emailError && <p className="text-xs text-destructive">{emailError}</p>}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password2">Пароль</Label>
                  <div className="relative">
                    <Input
                      id="password2"
                      type={showPassword ? "text" : "password"}
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      tabIndex={-1}
                    >
                      {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </button>
                  </div>
                  <p className="text-xs text-muted-foreground">Не менее 6 любых символов</p>
                </div>
                <Button type="submit" className="w-full" disabled={loading}>
                  {loading && <Loader2 className="mr-2 size-4 animate-spin" />}
                  Создать аккаунт
                </Button>
              </form>
            </TabsContent>
          </Tabs>

        </div>
      </div>
    </div>
  );
}
