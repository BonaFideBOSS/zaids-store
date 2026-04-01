"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface SettingsMap {
  storeName: string;
  heroTitle: string;
  heroSubtitle: string;
  heroImageUrl: string;
  announcementBarText: string;
  footerText: string;
}

const DEFAULT_SETTINGS: SettingsMap = {
  storeName: "",
  heroTitle: "",
  heroSubtitle: "",
  heroImageUrl: "",
  announcementBarText: "",
  footerText: "",
};

// ---------------------------------------------------------------------------
// Field configuration — drives the form rendering
// ---------------------------------------------------------------------------

interface FieldConfig {
  key: keyof SettingsMap;
  label: string;
  placeholder: string;
  description: string;
  type: "input" | "textarea";
}

const FIELDS: FieldConfig[] = [
  {
    key: "storeName",
    label: "Store Name",
    placeholder: "Zaid's Store",
    description: "Displayed in the browser tab and header.",
    type: "input",
  },
  {
    key: "heroTitle",
    label: "Hero Title",
    placeholder: "Welcome to our store",
    description: "Main heading on the homepage hero section.",
    type: "input",
  },
  {
    key: "heroSubtitle",
    label: "Hero Subtitle",
    placeholder: "Discover our latest collection",
    description: "Subheading beneath the hero title.",
    type: "textarea",
  },
  {
    key: "heroImageUrl",
    label: "Hero Image URL",
    placeholder: "https://example.com/hero.jpg",
    description: "Background image URL for the hero section.",
    type: "input",
  },
  {
    key: "announcementBarText",
    label: "Announcement Bar Text",
    placeholder: "Free shipping on orders above Rs. 999!",
    description: "Shown in the banner at the top of the store.",
    type: "input",
  },
  {
    key: "footerText",
    label: "Footer Text",
    placeholder: "2026 Zaid's Store. All rights reserved.",
    description: "Text displayed in the site footer.",
    type: "textarea",
  },
];

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function SiteSettingsForm() {
  const [settings, setSettings] = useState<SettingsMap>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Fetch current settings on mount
  useEffect(() => {
    async function fetchSettings() {
      try {
        const res = await fetch("/api/settings");
        if (!res.ok) {
          throw new Error("Failed to fetch settings");
        }
        const data: Record<string, string> = await res.json();
        setSettings({
          ...DEFAULT_SETTINGS,
          ...data,
        });
      } catch {
        toast.error("Failed to load settings. Please refresh the page.");
      } finally {
        setLoading(false);
      }
    }

    fetchSettings();
  }, []);

  function handleChange(key: keyof SettingsMap, value: string) {
    setSettings((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);

    try {
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => null);
        const message =
          body && typeof body === "object" && "error" in body
            ? String(body.error)
            : "Failed to save settings.";
        throw new Error(message);
      }

      const data: Record<string, string> = await res.json();
      setSettings({ ...DEFAULT_SETTINGS, ...data });
      toast.success("Settings saved successfully.");
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to save settings.";
      toast.error(message);
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Spinner className="size-6" />
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {FIELDS.map((field) => (
        <Card key={field.key}>
          <CardHeader>
            <CardTitle>{field.label}</CardTitle>
            <CardDescription>{field.description}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-2">
              <Label htmlFor={field.key}>{field.label}</Label>
              {field.type === "textarea" ? (
                <Textarea
                  id={field.key}
                  placeholder={field.placeholder}
                  value={settings[field.key]}
                  onChange={(e) => handleChange(field.key, e.target.value)}
                  rows={3}
                />
              ) : (
                <Input
                  id={field.key}
                  placeholder={field.placeholder}
                  value={settings[field.key]}
                  onChange={(e) => handleChange(field.key, e.target.value)}
                />
              )}
            </div>
          </CardContent>
        </Card>
      ))}

      <div className="flex justify-end">
        <Button type="submit" disabled={saving}>
          {saving && <Spinner className="mr-2" />}
          {saving ? "Saving..." : "Save Settings"}
        </Button>
      </div>
    </form>
  );
}
