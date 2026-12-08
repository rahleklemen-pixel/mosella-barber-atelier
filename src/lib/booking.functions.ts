import { createServerFn } from "@tanstack/react-start";
import { getRequestIP } from "@tanstack/react-start/server";
import { z } from "zod";
import { publicClient, BOOKING_ERRORS } from "./booking.server";

export const getBookingOptions = createServerFn({ method: "GET" }).handler(async () => {
  const sb = publicClient();
  const [s, b] = await Promise.all([
    sb.from("services").select("id, name, category, description, duration_minutes, price").eq("is_active", true).order("sort_order"),
    sb.from("barbers").select("id, display_name, title").eq("is_active", true).order("sort_order"),
  ]);
  if (s.error || b.error) {
    console.error(s.error ?? b.error);
    return { services: [], barbers: [], error: "Podatkov trenutno ni mogoče naložiti." };
  }
  return {
    services: s.data.map((x) => ({ ...x, price: Number(x.price) })),
    barbers: b.data,
    error: null as string | null,
  };
});

export const getSlots = createServerFn({ method: "GET" })
  .inputValidator((d) =>
    z.object({ barberId: z.uuid().nullable(), serviceId: z.uuid(), day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) }).parse(d),
  )
  .handler(async ({ data }) => {
    const { data: rows, error } = await publicClient().rpc("get_available_slots", {
      _barber: data.barberId as string,
      _service: data.serviceId,
      _day: data.day,
    });
    if (error) {
      console.error(error);
      return { slots: [] as string[], error: "Prostih terminov trenutno ni mogoče naložiti." };
    }
    const unique = Array.from(new Set((rows ?? []).map((r) => r.slot_start)));
    return { slots: unique, error: null as string | null };
  });

const bookingInput = z.object({
  barberId: z.uuid().nullable(),
  serviceId: z.uuid(),
  start: z.iso.datetime({ offset: true }),
  name: z.string().trim().min(2).max(100),
  email: z.email().max(255),
  phone: z.string().trim().regex(/^[+0-9 ()/-]{6,30}$/),
  requestKey: z.uuid(),
  website: z.string().max(0).optional(), // honeypot: must stay empty
});

export const createBooking = createServerFn({ method: "POST" })
  .inputValidator((d) => bookingInput.parse(d))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    let ip: string | null = null;
    try { ip = getRequestIP({ xForwardedFor: true }) ?? null; } catch { ip = null; }
    const { data: id, error } = await supabaseAdmin.rpc("create_booking", {
      _barber: data.barberId as string,
      _service: data.serviceId,
      _start: data.start,
      _name: data.name,
      _email: data.email,
      _phone: data.phone,
      _request_key: data.requestKey,
      _ip: ip as string,
    });
    if (error) {
      const code = Object.keys(BOOKING_ERRORS).find((k) => error.message.includes(k));
      if (!code) console.error(error);
      return { ok: false as const, error: code ? BOOKING_ERRORS[code]! : "Rezervacije ni bilo mogoče shraniti. Poskusite znova." };
    }
    return { ok: true as const, id: id as string };
  });

export type SiteContent = {
  services: { id: string; name: string; category: string; description: string; duration_minutes: number; price: number }[];
  barbers: { id: string; display_name: string; title: string; bio: string; specialties: string[]; photo_url: string | null }[];
  contact: { address: string; city: string; phone: string; email: string };
  hours: { day: string; time: string }[];
};

// Public website content: active services, active barbers, contact and opening hours.
export const getSiteContent = createServerFn({ method: "GET" }).handler(async (): Promise<SiteContent> => {
  const empty: SiteContent = { services: [], barbers: [], contact: { address: "", city: "", phone: "", email: "" }, hours: [] };
  try {
    const sb = publicClient();
    const [s, b, st] = await Promise.all([
      sb.from("services").select("id, name, category, description, duration_minutes, price").eq("is_active", true).order("sort_order"),
      sb.from("barbers").select("id, display_name, title, bio, specialties, photo_url").eq("is_active", true).order("sort_order"),
      sb.from("app_settings").select("key, value"),
    ]);
    if (s.error || b.error || st.error) { console.error(s.error ?? b.error ?? st.error); return empty; }
    const setting = (k: string) => st.data.find((x) => x.key === k)?.value;
    const contact = z.object({ address: z.string(), city: z.string(), phone: z.string(), email: z.string() }).safeParse(setting("contact"));
    const hours = z.array(z.object({ day: z.string(), time: z.string() })).safeParse(setting("opening_hours"));
    return {
      services: s.data.map((x) => ({ ...x, price: Number(x.price) })),
      barbers: b.data,
      contact: contact.success ? contact.data : empty.contact,
      hours: hours.success ? hours.data : [],
    };
  } catch (e) {
    console.error(e);
    return empty;
  }
});
