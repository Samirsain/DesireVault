"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { Selector } from "@astryxdesign/core/Selector";
import { Table } from "@astryxdesign/core/Table";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";

export type AdminPurchase = {
  id: string;
  orderRef: string | null;
  status: string;
  location: string | null;
  note: string | null;
  createdAt: string;
  verifiedAt: string | null;
}

const STATUS_OPTIONS = [
  { value: "VERIFIED", label: "Verified" },
  { value: "PENDING", label: "Pending" },
  { value: "FAILED", label: "Failed" },
];

async function send(url: string, method: string, body?: unknown) {
  const res = await fetch(url, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Something went wrong");
  return data;
}

const dateFmt = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" });

export function PurchasesClient({ initial }: { initial: AdminPurchase[] }) {
  const [purchases, setPurchases] = useState(initial);
  const [status, setStatus] = useState("VERIFIED");
  const [orderRef, setOrderRef] = useState("");
  const [location, setLocation] = useState("");
  const [note, setNote] = useState("");
  const [adding, setAdding] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setAdding(true);
    try {
      const { purchase } = await send("/api/admin/purchases", "POST", { status, orderRef, location, note });
      setPurchases((list) => [purchase, ...list]);
      setOrderRef("");
      setLocation("");
      setNote("");
      toast.success(status === "VERIFIED" ? "Purchase recorded and shown in live activity" : "Purchase recorded");
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setAdding(false);
    }
  }

  async function changeStatus(id: string, next: string) {
    try {
      const { purchase } = await send(`/api/admin/purchases/${id}`, "PATCH", { status: next });
      setPurchases((list) => list.map((p) => (p.id === id ? purchase : p)));
      toast.success("Status updated");
    } catch (err) {
      toast.error((err as Error).message);
    }
  }

  async function remove(id: string) {
    try {
      await send(`/api/admin/purchases/${id}`, "DELETE");
      setPurchases((list) => list.filter((p) => p.id !== id));
      setConfirmDelete(null);
      toast.success("Purchase deleted");
    } catch (err) {
      toast.error((err as Error).message);
    }
  }

  return (
    <VStack gap={5}>
      <VStack gap={1}>
        <Heading level={1}>Purchases</Heading>
        <Text color="secondary">Record bundle purchases after the payment is confirmed in Telegram.</Text>
      </VStack>
      <Banner
        status="info"
        title="Only Verified purchases appear in the homepage live activity, and only as a city or region. Never enter names, phone numbers or emails."
        container="section"
      />

      <Card padding={6}>
        <form onSubmit={add}>
          <VStack gap={4}>
            <Heading level={2}>Add a purchase</Heading>
            <HStack gap={4} wrap="wrap">
              <Selector label="Status" options={STATUS_OPTIONS} value={status} onChange={(v) => setStatus(v ?? "VERIFIED")} />
              <TextInput label="Order reference (optional)" value={orderRef} onChange={setOrderRef} />
              <TextInput
                label="City or region (optional)"
                description="Leave empty if you do not know it reliably."
                placeholder="Mumbai"
                value={location}
                onChange={setLocation}
              />
              <TextInput label="Private note (optional)" value={note} onChange={setNote} />
            </HStack>
            <HStack>
              <Button type="submit" variant="primary" isLoading={adding} label="Add purchase" />
            </HStack>
          </VStack>
        </form>
      </Card>

      <Table
        data={purchases}
        idKey="id"
        emptyState={<EmptyState title="No purchases recorded yet" />}
        columns={[
          {
            key: "createdAt",
            header: "Recorded",
            renderCell: (p: AdminPurchase) => <Text>{dateFmt.format(new Date(p.createdAt))}</Text>,
          },
          { key: "orderRef", header: "Order", renderCell: (p: AdminPurchase) => <Text>{p.orderRef || "—"}</Text> },
          { key: "location", header: "Location", renderCell: (p: AdminPurchase) => <Text>{p.location || "—"}</Text> },
          {
            key: "status",
            header: "Status",
            width: { type: "pixel", value: 180 },
            renderCell: (p: AdminPurchase) => (
              <Selector
                label="Status"
                options={STATUS_OPTIONS}
                value={p.status}
                onChange={(v) => v && v !== p.status && changeStatus(p.id, v)}
              />
            ),
          },
          { key: "note", header: "Note", renderCell: (p: AdminPurchase) => <Text color="secondary">{p.note || ""}</Text> },
          {
            key: "actions",
            header: "",
            width: { type: "pixel", value: 120 },
            renderCell: (p: AdminPurchase) =>
              confirmDelete === p.id ? (
                <Button variant="destructive" size="sm" label="Confirm" onClick={() => remove(p.id)} />
              ) : (
                <Button
                  variant="ghost"
                  size="sm"
                  isIconOnly
                  icon={<Trash2 className="size-4" />}
                  label="Delete purchase"
                  onClick={() => setConfirmDelete(p.id)}
                />
              ),
          },
        ]}
      />
    </VStack>
  );
}
