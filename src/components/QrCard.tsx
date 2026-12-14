"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Check, Copy, Download, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export function QrCard({ url, name }: { url: string; name: string }) {
  const [image, setImage] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let cancelled = false;
    QRCode.toDataURL(url, { width: 420, margin: 1, color: { dark: "#111111", light: "#ffffff" } })
      .then((value) => { if (!cancelled) setImage(value); })
      .catch(() => { if (!cancelled) setImage(""); });
    return () => { cancelled = true; };
  }, [url]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch { /* clipboard blocked */ }
  }

  async function share() {
    if (navigator.share) {
      await navigator.share({ title: name, url }).catch(() => {});
      return;
    }
    void copy();
  }

  return (
    <section className="rounded-2xl border border-border/60 bg-card p-4 shadow-sm" aria-labelledby="qr-title">
      <h2 id="qr-title" className="text-sm font-bold">لینک و QR رزرو</h2>
      <p className="mt-1 text-[11px] text-muted-foreground">این لینک صفحه عمومی رزرو را باز می‌کند. QR را چاپ کنید یا در اینستاگرام بگذارید.</p>
      <div className="mt-3 flex flex-col items-center gap-3 sm:flex-row sm:items-start">
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={image} alt={`کد QR رزرو ${name}`} width={132} height={132} className="rounded-xl border border-border/60 bg-white p-1" />
        ) : <div className="h-[132px] w-[132px] animate-pulse rounded-xl bg-muted" />}
        <div className="min-w-0 flex-1 space-y-2">
          <p dir="ltr" className="break-all rounded-xl bg-muted/60 px-3 py-2 text-[10px] text-muted-foreground">{url}</p>
          <div className="flex flex-wrap gap-2">
            <Button type="button" size="sm" variant="outline" onClick={copy}>{copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />} {copied ? "کپی شد" : "کپی لینک"}</Button>
            {image ? <a href={image} download={`tiyma-${name.slice(0, 12)}.png`} className="inline-flex h-8 items-center gap-1 rounded-full border border-border/60 px-3 text-[11px] font-semibold hover:bg-muted"><Download className="h-3.5 w-3.5" /> دانلود QR</a> : null}
            <Button type="button" size="sm" variant="outline" onClick={() => void share()}><Share2 className="h-3.5 w-3.5" /> اشتراک</Button>
          </div>
        </div>
      </div>
    </section>
  );
}
