"use client";

import { useState } from 'react';
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Loader2, LogIn } from 'lucide-react';

const loginSchema = z.object({
  password: z.string().min(1, "La password è richiesta"),
});

type LoginFormValues = z.infer<typeof loginSchema>;

interface LoginFormProps {
  onLoginSuccess: () => void;
}

// !!! AVVISO DI SICUREZZA !!!
// Questa è una password hardcoded SOLO per scopi di prototipazione.
// NON USARE QUESTO METODO IN PRODUZIONE.
// Implementare un sistema di autenticazione sicuro (es. Firebase Auth, NextAuth.js).
const HARDCODED_PASSWORD = "admin123";

export default function LoginForm({ onLoginSuccess }: LoginFormProps) {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      password: "",
    },
  });

  const onSubmit = async (data: LoginFormValues) => {
    setIsLoading(true);
    // Simula una chiamata di rete
    await new Promise(resolve => setTimeout(resolve, 1000));

    if (data.password === HARDCODED_PASSWORD) {
      toast({
        title: "Accesso Riuscito",
        description: "Benvenuto nel pannello di amministrazione.",
        variant: "default",
        className: "bg-green-500 text-white",
      });
      onLoginSuccess();
    } else {
      toast({
        title: "Accesso Fallito",
        description: "Password errata. Riprova.",
        variant: "destructive",
      });
      form.reset(); // Resetta il campo password
    }
    setIsLoading(false);
  };

  return (
    <div className="flex justify-center items-center min-h-[calc(100vh-200px)]">
      <Card className="w-full max-w-md shadow-xl">
        <CardHeader className="text-center">
          <CardTitle className="text-3xl font-bold">Accesso Admin</CardTitle>
          <CardDescription>Inserisci la password per accedere al pannello di amministrazione.</CardDescription>
        </CardHeader>
        <form onSubmit={form.handleSubmit(onSubmit)}>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                placeholder="••••••••"
                {...form.register("password")}
                disabled={isLoading}
              />
              {form.formState.errors.password && (
                <p className="text-sm text-destructive">{form.formState.errors.password.message}</p>
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              Suggerimento (solo per prototipo): la password è <code className="font-mono bg-muted px-1 rounded">admin123</code>
            </p>
          </CardContent>
          <CardFooter>
            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Accesso in corso...
                </>
              ) : (
                <>
                  <LogIn className="mr-2 h-4 w-4" />
                  Accedi
                </>
              )}
            </Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
