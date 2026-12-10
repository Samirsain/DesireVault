"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Heading } from "@astryxdesign/core/Heading";
import { Switch } from "@astryxdesign/core/Switch";
import { Text } from "@astryxdesign/core/Text";
import { TextArea } from "@astryxdesign/core/TextArea";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";

export interface SettingsValues {
  brandName: string;
  bundleName: string;
  bundlePrice: string;
  bundleTitle: string;
  bundleDescription: string;
  displayedVideoCount: string;
  bundleBenefits: string;
  purchaseButtonText: string;
  telegramUrl: string;
  purchaseSectionEnabled: boolean;
  activityPanelEnabled: boolean;
}

export function SettingsForm({ initial }: { initial: SettingsValues }) {
  const [values, setValues] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = <K extends keyof SettingsValues>(key: K) => (value: SettingsValues[K]) =>
    setValues((v) => ({ ...v, [key]: value }));

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    const res = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    }).catch(() => null);
    const data = await res?.json().catch(() => ({}));
    setSaving(false);
    if (!res?.ok) return setError(data?.error || "Could not save the settings.");
    setValues(data.settings);
    toast.success("Saved. The homepage shows the changes now.");
  }

  const count = values.displayedVideoCount;

  return (
    <form onSubmit={save}>
      <VStack gap={5} maxWidth={760}>
        <VStack gap={1}>
          <Heading level={1}>Homepage &amp; bundle</Heading>
          <Text color="secondary">Changes appear on the homepage as soon as you save.</Text>
        </VStack>
        {error && <Banner status="error" title={error} container="section" />}
        {!values.telegramUrl && (
          <Banner
            status="warning"
            title="Add your Telegram link so the purchase button works."
            container="section"
          />
        )}

        <Card padding={6}>
          <VStack gap={5}>
            <Heading level={2}>Purchase section</Heading>
            <Switch
              label="Show the purchase section"
              value={values.purchaseSectionEnabled}
              onChange={set("purchaseSectionEnabled")}
            />
            <TextInput
              type="url"
              label="Telegram link"
              description="Where the purchase button sends visitors, for example https://t.me/yourchannel."
              placeholder="https://t.me/…"
              value={values.telegramUrl}
              onChange={set("telegramUrl")}
              width="100%"
            />
            <TextInput
              label="Bundle name"
              description="Shown above the offer and in the live purchase activity."
              value={values.bundleName}
              onChange={set("bundleName")}
              width="100%"
            />
            <TextInput
              label="Price"
              description="Shown next to the buy button, for example ₹499. Leave empty to hide it."
              value={values.bundlePrice}
              onChange={set("bundlePrice")}
            />
            <TextInput
              label="Video count"
              description="Shown wherever {count} appears below."
              value={values.displayedVideoCount}
              onChange={set("displayedVideoCount")}
            />
            <TextInput
              label="Title"
              description={`Preview: ${values.bundleTitle.replaceAll("{count}", count)}`}
              value={values.bundleTitle}
              onChange={set("bundleTitle")}
              width="100%"
            />
            <TextArea label="Description" value={values.bundleDescription} onChange={set("bundleDescription")} rows={3} />
            <TextArea
              label="Benefits"
              description="One per line. Only list what your offer really includes."
              value={values.bundleBenefits}
              onChange={set("bundleBenefits")}
              rows={5}
            />
            <TextInput
              label="Button text"
              description={`Preview: ${values.purchaseButtonText.replaceAll("{count}", count)}`}
              value={values.purchaseButtonText}
              onChange={set("purchaseButtonText")}
              width="100%"
            />
          </VStack>
        </Card>

        <Card padding={6}>
          <VStack gap={5}>
            <Heading level={2}>Live activity &amp; brand</Heading>
            <Switch
              label="Show the live purchase activity panel"
              description="Only purchases you mark as verified appear, with no personal details."
              value={values.activityPanelEnabled}
              onChange={set("activityPanelEnabled")}
            />
            <TextInput label="Site name" value={values.brandName} onChange={set("brandName")} />
          </VStack>
        </Card>

        <Button type="submit" variant="primary" size="lg" isLoading={saving} label="Save changes" />
      </VStack>
    </form>
  );
}
