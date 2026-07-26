'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { supabase } from '@/lib/supabase';
import { getOwebSignupUrl } from '@/lib/oweb';
import { ContinueWithOweb } from '@/components/continue-with-oweb';
import { ExternalLink } from 'lucide-react';
import Image from 'next/image';
import { useTheme } from 'next-themes';
import { ShineBorder } from '@/src/components/magicui/shine-border';

/**
 * Kanba is an OWeb constellation app — identities live on OWeb / One OS.
 * This page steers people to Continue with OWeb instead of a Kanba-only signup.
 */
export default function SignUpPage() {
  const [checkingAuth, setCheckingAuth] = useState(true);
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
          <CardTitle className="text-2xl">Get started with Kanba</CardTitle>
          <CardDescription>
            Kanba uses your OneID (OWeb constellation account). Continue with OWeb if you
            already have one — you do not need a separate Kanba signup.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <ContinueWithOweb />

          <Button asChild variant="outline" className="w-full">
            <Link href="/login">I already have an OWeb account — sign in here</Link>
          </Button>

          <div className="relative py-1">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-card px-2 text-muted-foreground">new to OWeb?</span>
            </div>
          </div>

          <Button asChild variant="secondary" className="w-full">
            <a href={getOwebSignupUrl()}>
              Create an OWeb account
              <ExternalLink className="ml-2 h-4 w-4" />
            </a>
          </Button>

          <p className="text-center text-xs text-muted-foreground pt-2">
            By continuing you agree to our{' '}
            <Link href="/terms" className="text-primary hover:underline">
              Terms of Service
            </Link>{' '}
            and{' '}
            <Link href="/privacy" className="text-primary hover:underline">
              Privacy Policy
            </Link>
            .
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
