"use client";

import { useEffect } from "react";
import { captureRef } from "@/lib/partnerRef";

// Mounted once on every page (RootHtml): remembers a partner code that arrives in the address. Renders nothing.
export default function PartnerRef() {
  useEffect(() => { captureRef(); }, []);
  return null;
}
