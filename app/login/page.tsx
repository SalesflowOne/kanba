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
import { getOwebSignupUrl, getOwebUrl } from '@/lib/oweb';
import { ContinueWithOweb } from '@/components/continue-with-oweb';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';
import Image from 'next/image';
import { useTheme } from 'next-themes';
import { ShineBorder } from '@/src/components/magicui/shine-border';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [showLocalSignIn, setShowLocalSignIn] = useState(false);
  const router = useRouter();
  const { theme } = useTheme();

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user) {
          router.push('/dashboard');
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
        router.push('/dashboard');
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
          // Shared One OS / OWeb Auth — keep redirect on this satellite origin
          redirectTo: `${window.location.origin}/dashboard`,
        },
      });
      if (error) {
        toast.error(error.message);
      }
    } catch {
      toast.error('An unexpected error occurred');
    } finally {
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
          <CardTitle className="text-2xl">Welcome back</CardTitle>
          <CardDescription>
            Sign in with your OneID (OWeb account) — no separate Kanba signup
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <ContinueWithOweb disabled={loading} />
          <p className="text-xs text-center text-muted-foreground">
            Opens{' '}
            <a
              href={getOwebUrl()}
              className="text-primary hover:underline"
              target="_blank"
              rel="noreferrer"
            >
              OWeb
            </a>{' '}
            so you can sign in and launch Kanba from the App Store.
          </p>

          <div className="relative py-1">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-card px-2 text-muted-foreground">or sign in here</span>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <Button
              type="button"
              variant="outline"
              className="w-full flex items-center justify-center gap-2"
              onClick={() => handleOAuthSignIn('google')}
              disabled={loading}
            >
              <Image src="/google.svg" alt="Google" width={20} height={20} />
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
                alt="GitHub"
                width={20}
                height={20}
                className="dark:invert"
              />
              Continue with GitHub
            </Button>
          </div>

          {!showLocalSignIn ? (
            <Button
              type="button"
              variant="ghost"
              className="w-full text-sm"
              onClick={() => setShowLocalSignIn(true)}
              disabled={loading}
            >
              Use email & password
            </Button>
          ) : (
            <form onSubmit={handleLogin} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="Enter your OWeb email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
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
                />
              </div>
              <Button type="submit" className="w-full" disabled={loading}>
                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Sign in with OWeb account
              </Button>
            </form>
          )}

          <div className="pt-2 text-center text-sm space-y-2">
            <div>
              <Link href="/forgot-password" className="text-primary hover:underline">
                Forgot your password?
              </Link>
            </div>
            <div>
              <span className="text-muted-foreground">New to OWeb? </span>
              <a
                href={getOwebSignupUrl()}
                className="text-primary hover:underline"
              >
                Create an OWeb account
              </a>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
