"use client";

import { SiteSettingsForm } from "@/components/admin/site-settings-form";

export default function AdminSettingsPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-6 py-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Site Settings</h1>
        <p className="text-muted-foreground">
          Manage your store name, hero section, announcement bar, and footer
          content.
        </p>
      </div>

      <SiteSettingsForm />
    </div>
  );
}
