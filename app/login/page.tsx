/* eslint-disable react/no-unescaped-entities */
'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { supabase } from '@/lib/supabase';
import { getOwebAccountUrl, getOwebContinueUrl, getOwebSignupUrl } from '@/lib/oweb';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';
import Image from 'next/image';
import { useTheme } from 'next-themes';
import { ShineBorder } from '@/src/components/magicui/shine-border';

/**
 * Product sign-in page (Google-style): authenticate with OneID here, then enter
 * Kanba's app flow (/dashboard). Optional central picker: getOwebContinueUrl().
 */
export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const router = useRouter();
  const { theme } = useTheme();

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user) {
          router.replace('/dashboard');
          return;
        }
      } catch (error) {
        console.error('Auth check error:', error);
      } finally {
        setCheckingAuth(false);
      }
    };

    checkAuth();
  }, [router]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        toast.error(error.message);
      } else {
        toast.success('Welcome back!');
        router.replace('/dashboard');
      }
    } catch {
      toast.error('An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  };

  const handleOAuthSignIn = async (provider: 'google' | 'github') => {
    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          // Shared One OS auth — return to Kanba, not OWeb
          redirectTo: `${window.location.origin}/dashboard`,
        },
      });
      if (error) {
        toast.error(error.message);
        setLoading(false);
      }
    } catch {
      toast.error('An unexpected error occurred');
      setLoading(false);
    }
  };

  if (checkingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background to-muted/20 p-4">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background to-muted/20 p-4">
      <Card className="w-full max-w-md relative overflow-hidden">
        <ShineBorder shineColor={['#A07CFE', '#FE8FB5', '#FFBE7B']} />

        <CardHeader className="text-center">
          <div className="flex justify-center mb-4">
            <Image
              src={theme === 'light' ? '/logo-light.png' : '/logo-dark.png'}
              width={50}
              height={50}
              alt="Kanba Logo"
            />
          </div>
          <CardTitle className="text-2xl">Sign in to Kanba</CardTitle>
          <CardDescription>
            Use your OneID (same Google, GitHub, or email as OWeb). After you
            sign in, you continue into Kanba — not the OWeb control plane.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col gap-2">
            <Button
              type="button"
              className="w-full flex items-center justify-center gap-2"
              onClick={() => handleOAuthSignIn('google')}
              disabled={loading}
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Image src="/google.svg" alt="" width={20} height={20} />
              )}
              Continue with Google
            </Button>
            <Button
              type="button"
              variant="outline"
              className="w-full flex items-center justify-center gap-2"
              onClick={() => handleOAuthSignIn('github')}
              disabled={loading}
            >
              <Image
                src="/github.svg"
                alt=""
                width={20}
                height={20}
                className="dark:invert"
              />
              Continue with GitHub
            </Button>
          </div>

          <div className="relative py-1">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-card px-2 text-muted-foreground">or email</span>
            </div>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="Your OneID email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="current-password"
              />
            </div>
            <Button type="submit" className="w-full" disabled={loading}>
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Sign in
            </Button>
          </form>

          <div className="pt-2 text-center text-sm space-y-2">
            <div>
              <Link href="/forgot-password" className="text-primary hover:underline">
                Forgot your password?
              </Link>
            </div>
            <div>
              <span className="text-muted-foreground">New here? </span>
              <Link href="/signup" className="text-primary hover:underline">
                Create a OneID
              </Link>
            </div>
            <p className="text-xs text-muted-foreground pt-2">
              Prefer the OWeb account picker?{' '}
              <a href={getOwebContinueUrl()} className="text-primary hover:underline">
                Sign in on OWeb
              </a>
              {' '}(returns here via SSO)
              {' · '}
              <a
                href={getOwebAccountUrl()}
                className="text-primary hover:underline"
                target="_blank"
                rel="noreferrer"
              >
                Account settings
              </a>
              {' · '}
              <a href={getOwebSignupUrl()} className="text-primary hover:underline">
                Create OneID
              </a>
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
