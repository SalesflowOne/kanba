"use client";

import { useTheme } from "next-themes";
import { useUser } from "@/components/user-provider";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Form, FormItem, FormLabel, FormControl, FormMessage } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";
import { formatOneId } from "@/lib/oneid";
import { getOwebAccountUrl } from "@/lib/oweb";
import Link from "next/link";
import { ExternalLink } from "lucide-react";

export default function SettingsPage() {
  const { theme, setTheme } = useTheme();
  const { user, loading } = useUser();
  const [saving, setSaving] = useState(false);
  const [localName, setLocalName] = useState(user?.full_name || "");
  const [oneId, setOneId] = useState<string | null>(user?.one_id || null);

  const form = useForm({
    defaultValues: {
      full_name: localName,
    },
    values: {
      full_name: localName,
    },
  });

  useEffect(() => {
    async function fetchProfile() {
      if (!user?.id) return;
      const { data, error } = await supabase
        .from("kb_profiles")
        .select("full_name, one_id")
        .eq("id", user.id)
        .single();
      if (!error && data) {
        if (data.full_name) {
          setLocalName(data.full_name);
          form.setValue("full_name", data.full_name);
        }
        if (data.one_id) setOneId(data.one_id);
      }
    }
    fetchProfile();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  async function onSubmit(values: { full_name: string }) {
    setSaving(true);
    const { error } = await supabase
      .from("kb_profiles")
      .update({ full_name: values.full_name })
      .eq("id", user?.id);
    setSaving(false);
    if (error) {
      toast.error("Name update failed: " + error.message);
    } else {
      setLocalName(values.full_name);
      toast.success("Name updated successfully!");
    }
  }

  const oneIdDisplay = formatOneId(oneId || user?.one_id) || user?.one_id_display;

  return (
    <div className="max-w-lg mx-auto py-10 space-y-8">
      <h1 className="text-2xl font-bold mb-6">Settings</h1>

      <div className="flex items-center justify-between p-4 border rounded-xl bg-muted/30">
        <span className="font-medium">Theme</span>
        <div className="flex items-center gap-2">
          <span className="text-sm">Light</span>
          <Switch
            checked={theme === "dark"}
            onCheckedChange={() => setTheme(theme === "dark" ? "light" : "dark")}
            id="theme-toggle"
          />
          <span className="text-sm">Dark</span>
        </div>
      </div>

      <div className="flex items-center gap-4 p-4 border rounded-xl bg-muted/30">
        <Avatar className="h-14 w-14">
          {user?.avatar_url ? (
            <AvatarImage src={user.avatar_url} alt={localName || user.email || "User"} />
          ) : (
            <AvatarFallback>{localName?.[0]?.toUpperCase() || user?.email?.[0]?.toUpperCase() || "?"}</AvatarFallback>
          )}
        </Avatar>
        <div>
          <div className="font-semibold text-lg">{localName || "Anonymous User"}</div>
          {oneIdDisplay ? (
            <div className="text-sm font-medium text-foreground/80">{oneIdDisplay}</div>
          ) : null}
          <div className="text-sm text-muted-foreground">{user?.email}</div>
        </div>
      </div>

      <div className="p-4 border rounded-xl bg-muted/30 space-y-3">
        <div>
          <div className="font-medium">OneID</div>
          <p className="text-sm text-muted-foreground mt-1">
            Your constellation username. Claim or change it in OWeb — Kanba shows the projection here.
          </p>
        </div>
        <div className="text-lg font-semibold">
          {oneIdDisplay || "Not claimed yet"}
        </div>
        <Button asChild variant="outline" className="w-full sm:w-auto">
          <a href={getOwebAccountUrl()} target="_blank" rel="noreferrer">
            Manage OneID on OWeb
            <ExternalLink className="ml-2 h-4 w-4" />
          </a>
        </Button>
      </div>

      <div className="p-4 border rounded-xl bg-muted/30">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormItem>
              <FormLabel>Display name (Kanba)</FormLabel>
              <FormControl>
                <Input
                  {...form.register("full_name", { required: "Name is required" })}
                  placeholder="Enter your display name"
                  disabled={loading || saving}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
            <Button type="submit" disabled={loading || saving}>
              {saving ? "Saving..." : "Update Name"}
            </Button>
          </form>
        </Form>
      </div>

      <p className="text-xs text-muted-foreground">
        Billing and workspace app access are managed in{" "}
        <Link href={getOwebAccountUrl()} className="underline" target="_blank">
          OWeb
        </Link>
        . Kanba project roles stay in-app.
      </p>
    </div>
  );
}
