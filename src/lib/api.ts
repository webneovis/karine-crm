import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { normalizeAppointmentStatus } from "./appointment-status";
import { categoryServiceColor } from "./service-catalog";
import type {
  Appointment,
  AppointmentFull,
  AppointmentService,
  Client,
  Profile,
  Reminder,
  Service,
  ServiceCategory,
  TimeBlock,
  WorkDay,
} from "./types";

async function currentUserId() {
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) throw new Error("Требуется вход в систему");
  return data.user.id;
}

function unwrap<T>(res: { data: T; error: { message: string } | null }): NonNullable<T> {
  if (res.error) throw new Error(res.error.message);
  return res.data as NonNullable<T>;
}

/* ---------------- profile ---------------- */

export function useProfile() {
  return useQuery({
    queryKey: ["profile"],
    queryFn: async (): Promise<Profile> => {
      const uid = await currentUserId();
      const existing = unwrap(
        await supabase.from("profiles").select("*").eq("id", uid).maybeSingle(),
      );
      if (existing) return existing;
      return unwrap(await supabase.from("profiles").insert({ id: uid }).select("*").single());
    },
  });
}

export function useUpdateProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (patch: Partial<Profile>) => {
      const uid = await currentUserId();
      return unwrap(
        await supabase.from("profiles").update(patch).eq("id", uid).select("*").single(),
      );
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["profile"] }),
  });
}

/* ---------------- categories ---------------- */

export function useCategories() {
  return useQuery({
    queryKey: ["categories"],
    queryFn: async (): Promise<ServiceCategory[]> =>
      unwrap(
        await supabase
          .from("service_categories")
          .select("*")
          .order("sort_order")
          .order("created_at"),
      ) ?? [],
  });
}

export function useSaveCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { id?: string; name: string; color?: string }) => {
      const uid = await currentUserId();
      if (input.id) {
        return unwrap(
          await supabase
            .from("service_categories")
            .update({ name: input.name, ...(input.color ? { color: input.color } : {}) })
            .eq("id", input.id)
            .select("*")
            .single(),
        );
      }
      return unwrap(
        await supabase
          .from("service_categories")
          .insert({ name: input.name, user_id: uid, ...(input.color ? { color: input.color } : {}) })
          .select("*")
          .single(),
      );
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["categories"] });
      qc.invalidateQueries({ queryKey: ["services"] });
    },
  });
}

export function useDeleteCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("service_categories").delete().eq("id", id);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["categories"] });
      qc.invalidateQueries({ queryKey: ["services"] });
    },
  });
}

/* ---------------- services ---------------- */

export function useServices() {
  return useQuery({
    queryKey: ["services"],
    queryFn: async (): Promise<Service[]> => {
      const rows = unwrap(await supabase.from("services").select("*, category:service_categories(color)").order("created_at")) ?? [];
      return rows.map(({ category, ...service }) => ({ ...service, color: categoryServiceColor(category) }));
    },
  });
}

export type ServiceInput = {
  id?: string;
  category_id: string | null;
  name: string;
  duration_min: number;
  price: number;
  description: string | null;
  is_active: boolean;
  is_archived?: boolean;
};

export function useSaveService() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: ServiceInput) => {
      const uid = await currentUserId();
      const { id, ...rest } = input;
      if (id) {
        return unwrap(
          await supabase.from("services").update(rest).eq("id", id).select("*").single(),
        );
      }
      return unwrap(
        await supabase
          .from("services")
          .insert({ ...rest, user_id: uid })
          .select("*")
          .single(),
      );
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["services"] }),
  });
}

export function useServiceMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { id: string; action: "archive" | "restore" | "delete" }) => {
      if (input.action === "delete") {
        const { error } = await supabase.from("services").delete().eq("id", input.id);
        if (error) throw new Error(error.message);
        return;
      }
      const { error } = await supabase
        .from("services")
        .update({ is_archived: input.action === "archive" })
        .eq("id", input.id);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["services"] }),
  });
}

/* ---------------- clients ---------------- */

export function useClients() {
  return useQuery({
    queryKey: ["clients"],
    queryFn: async (): Promise<Client[]> =>
      unwrap(await supabase.from("clients").select("*").order("first_name")) ?? [],
  });
}

export type ClientInput = Omit<Client, "id" | "user_id" | "created_at" | "updated_at"> & {
  id?: string;
};

export function useSaveClient() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: ClientInput) => {
      const uid = await currentUserId();
      const { id, ...rest } = input;
      if (id) {
        return unwrap(
          await supabase.from("clients").update(rest).eq("id", id).select("*").single(),
        );
      }
      return unwrap(
        await supabase
          .from("clients")
          .insert({ ...rest, user_id: uid })
          .select("*")
          .single(),
      );
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["clients"] }),
  });
}

export function useDeleteClient() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("clients").delete().eq("id", id);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["clients"] });
      qc.invalidateQueries({ queryKey: ["appointments"] });
    },
  });
}

/* ---------------- appointments ---------------- */

export function useAppointments() {
  return useQuery({
    queryKey: ["appointments"],
    queryFn: async (): Promise<AppointmentFull[]> => {
      const rows = unwrap(
        await supabase
          .from("appointments")
          .select("*, client:clients(*), services:appointment_services(*)")
          .order("starts_at", { ascending: true }),
      ) as unknown as AppointmentFull[] | null;
      return (rows ?? []).map((a) => ({ ...a, status: normalizeAppointmentStatus(a.status) }));
    },
  });
}

export type AppointmentInput = {
  id?: string;
  client_id: string;
  starts_at: string;
  ends_at: string;
  comment: string | null;
  location?: "home" | "salon";
  status: Appointment["status"];
  services: Array<Pick<AppointmentService, "service_id" | "name" | "price" | "duration_min" | "color">>;
};

export function useSaveAppointment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: AppointmentInput) => {
      const uid = await currentUserId();
      const totalPrice = input.services.reduce((s, x) => s + Number(x.price), 0);
      const totalDuration = input.services.reduce((s, x) => s + Number(x.duration_min), 0);
      const payload = {
        client_id: input.client_id,
        starts_at: input.starts_at,
        ends_at: input.ends_at,
        comment: input.comment,
        location: input.location ?? "home",
        status: input.status,
        total_price: totalPrice,
        total_duration: totalDuration,
      };

      const isMissingLocationColumn = (err: { message?: string } | null | undefined) =>
        Boolean(err?.message?.includes("location") && err?.message?.includes("schema cache"));

      let appointmentId = input.id;
      if (appointmentId) {
        let updateRes = await supabase
          .from("appointments")
          .update(payload)
          .eq("id", appointmentId)
          .select("id")
          .single();
        if (isMissingLocationColumn(updateRes.error)) {
          if (input.location === "salon") {
            throw new Error(
              "Не удалось сохранить место проведения «В салоне»: в базе данных ещё не создана колонка location. Выполните миграцию 0004_add_appointment_location.sql в Supabase SQL Editor.",
            );
          }
          const { location: _location, ...fallbackPayload } = payload;
          updateRes = await supabase
            .from("appointments")
            .update(fallbackPayload)
            .eq("id", appointmentId)
            .select("id")
            .single();
        }
        unwrap(updateRes);
        const { error } = await supabase
          .from("appointment_services")
          .delete()
          .eq("appointment_id", appointmentId);
        if (error) throw new Error(error.message);
      } else {
        let insertRes = await supabase
          .from("appointments")
          .insert({ ...payload, user_id: uid })
          .select("id")
          .single();
        if (isMissingLocationColumn(insertRes.error)) {
          if (input.location === "salon") {
            throw new Error(
              "Не удалось сохранить место проведения «В салоне»: в базе данных ещё не создана колонка location. Выполните миграцию 0004_add_appointment_location.sql в Supabase SQL Editor.",
            );
          }
          const { location: _location, ...fallbackPayload } = payload;
          insertRes = await supabase
            .from("appointments")
            .insert({ ...fallbackPayload, user_id: uid })
            .select("id")
            .single();
        }
        const created = unwrap(insertRes);
        appointmentId = created.id;
      }

      if (!appointmentId) throw new Error("Не удалось сохранить запись");
      if (input.services.length) {
        const { error } = await supabase.from("appointment_services").insert(
          input.services.map((s) => ({
            ...s,
            appointment_id: appointmentId,
            user_id: uid,
          })),
        );
        if (error) throw new Error(error.message);
      }
      return appointmentId;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["appointments"] }),
  });
}

export function useUpdateAppointment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { id: string; patch: Partial<Appointment> }) => {
      const { error } = await supabase
        .from("appointments")
        .update(input.patch)
        .eq("id", input.id);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["appointments"] }),
  });
}

export function useRescheduleAppointment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { id: string; start: string; timezone: string }) =>
      unwrap(await supabase.rpc("reschedule_appointment", { p_id: input.id, p_start: input.start, p_timezone: input.timezone })),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["appointments"] }),
  });
}

export function useDeleteAppointment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("appointments").delete().eq("id", id);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["appointments"] }),
  });
}

/* ---------------- schedule ---------------- */

export function useWorkDays() {
  return useQuery({
    queryKey: ["work_days"],
    queryFn: async (): Promise<WorkDay[]> =>
      unwrap(await supabase.from("work_days").select("*").order("day")) ?? [],
  });
}

export type WorkDayInput = {
  day: string;
  is_working: boolean;
  start_time: string;
  end_time: string;
  break_start: string | null;
  break_end: string | null;
};

function sortWorkDays(days: WorkDay[]) {
  return [...days].sort((a, b) => a.day.localeCompare(b.day));
}

/** Оптимистичное сохранение одного дня: кэш обновляется мгновенно, без спиннеров. */
export function useSaveWorkDay() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: WorkDayInput) => {
      const uid = await currentUserId();
      const { error } = await supabase
        .from("work_days")
        .upsert({ ...input, user_id: uid }, { onConflict: "user_id,day" });
      if (error) throw new Error(error.message);
    },
    onMutate: async (input) => {
      await qc.cancelQueries({ queryKey: ["work_days"] });
      const prevDay = qc.getQueryData<WorkDay[]>(["work_days"])?.find((d) => d.day === input.day);
      qc.setQueryData<WorkDay[]>(["work_days"], (old = []) => {
        const base: WorkDay = prevDay ?? {
          id: crypto.randomUUID(),
          user_id: "",
          day: input.day,
          is_working: input.is_working,
          start_time: input.start_time,
          end_time: input.end_time,
          break_start: null,
          break_end: null,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };
        return sortWorkDays([...old.filter((d) => d.day !== input.day), { ...base, ...input }]);
      });
      return { prevDay };
    },
    onError: (_error, input, context) => {
      // Откатываем только этот день и только если его не менял более поздний запрос.
      qc.setQueryData<WorkDay[]>(["work_days"], (old = []) => {
        const current = old.find((d) => d.day === input.day);
        if (current && (current.is_working !== input.is_working || current.start_time !== input.start_time || current.end_time !== input.end_time)) return old;
        const rest = old.filter((d) => d.day !== input.day);
        return context?.prevDay ? sortWorkDays([...rest, context.prevDay]) : rest;
      });
    },
  });
}

export function useTimeBlocks() {
  return useQuery({
    queryKey: ["time_blocks"],
    queryFn: async (): Promise<TimeBlock[]> =>
      unwrap(await supabase.from("time_blocks").select("*").order("day")) ?? [],
  });
}

export type TimeBlockInput = {
  day: string;
  start_time: string;
  end_time: string;
  title: string | null;
};

function sortTimeBlocks(blocks: TimeBlock[]) {
  return [...blocks].sort((a, b) => a.day.localeCompare(b.day) || a.start_time.localeCompare(b.start_time));
}

export function useSaveTimeBlock() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: TimeBlockInput) => {
      const uid = await currentUserId();
      return unwrap(
        await supabase
          .from("time_blocks")
          .insert({ ...input, user_id: uid })
          .select("*")
          .single(),
      );
    },
    onMutate: async (input) => {
      await qc.cancelQueries({ queryKey: ["time_blocks"] });
      const temp: TimeBlock = {
        id: crypto.randomUUID(),
        user_id: "",
        created_at: new Date().toISOString(),
        ...input,
      };
      qc.setQueryData<TimeBlock[]>(["time_blocks"], (old = []) => sortTimeBlocks([...old, temp]));
      return { tempId: temp.id };
    },
    onError: (_error, _input, context) => {
      qc.setQueryData<TimeBlock[]>(["time_blocks"], (old = []) => old.filter((b) => b.id !== context?.tempId));
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["time_blocks"] }),
  });
}

export function useUpdateTimeBlock() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: TimeBlockInput & { id: string }) => {
      const { id, ...patch } = input;
      const { error } = await supabase.from("time_blocks").update(patch).eq("id", id);
      if (error) throw new Error(error.message);
    },
    onMutate: async (input) => {
      await qc.cancelQueries({ queryKey: ["time_blocks"] });
      const prev = qc.getQueryData<TimeBlock[]>(["time_blocks"])?.find((b) => b.id === input.id);
      qc.setQueryData<TimeBlock[]>(["time_blocks"], (old = []) =>
        sortTimeBlocks(old.map((b) => (b.id === input.id ? { ...b, ...input } : b))),
      );
      return { prev };
    },
    onError: (_error, input, context) => {
      if (!context?.prev) return;
      qc.setQueryData<TimeBlock[]>(["time_blocks"], (old = []) =>
        sortTimeBlocks(old.map((b) => (b.id === input.id ? context.prev! : b))),
      );
    },
  });
}

export function useDeleteTimeBlock() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("time_blocks").delete().eq("id", id);
      if (error) throw new Error(error.message);
    },
    onMutate: async (id) => {
      await qc.cancelQueries({ queryKey: ["time_blocks"] });
      const prev = qc.getQueryData<TimeBlock[]>(["time_blocks"])?.find((b) => b.id === id);
      qc.setQueryData<TimeBlock[]>(["time_blocks"], (old = []) => old.filter((b) => b.id !== id));
      return { prev };
    },
    onError: (_error, _id, context) => {
      if (!context?.prev) return;
      qc.setQueryData<TimeBlock[]>(["time_blocks"], (old = []) => sortTimeBlocks([...old, context.prev!]));
    },
  });
}

/* ---------------- reminders ---------------- */

export function useReminders() {
  return useQuery({
    queryKey: ["reminders"],
    queryFn: async (): Promise<Reminder[]> =>
      unwrap(await supabase.from("reminders").select("*").order("day").order("time")) ?? [],
  });
}

export type ReminderInput = {
  id?: string;
  title: string;
  description: string | null;
  day: string;
  time: string | null;
  color: string;
  is_done: boolean;
};

export function useSaveReminder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: ReminderInput) => {
      const uid = await currentUserId();
      const { id, ...rest } = input;
      if (id) {
        return unwrap(
          await supabase.from("reminders").update(rest).eq("id", id).select("*").single(),
        );
      }
      return unwrap(
        await supabase
          .from("reminders")
          .insert({ ...rest, user_id: uid })
          .select("*")
          .single(),
      );
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["reminders"] }),
  });
}

export function useDeleteReminder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("reminders").delete().eq("id", id);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["reminders"] }),
  });
}

/* ---------------- storage ---------------- */

export async function uploadImage(bucket: "avatars" | "client-photos", file: File) {
  const uid = await currentUserId();
  const ext = file.name.split(".").pop() ?? "jpg";
  const path = `${uid}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from(bucket).upload(path, file, { upsert: true });
  if (error) throw new Error(error.message);
  return `${bucket}:${path}`;
}

/** Приватные бакеты — отдаём подписанную ссылку. */
export async function resolveImageUrl(ref: string | null | undefined) {
  if (!ref) return null;
  if (ref.startsWith("http")) return ref;
  const [bucket, ...rest] = ref.split(":");
  const path = rest.join(":");
  if (!bucket || !path) return null;
  const { data } = await supabase.storage.from(bucket).createSignedUrl(path, 60 * 60 * 8);
  return data?.signedUrl ?? null;
}

export function useSignedUrl(ref: string | null | undefined) {
  return useQuery({
    queryKey: ["signed-url", ref],
    queryFn: () => resolveImageUrl(ref),
    enabled: !!ref,
    staleTime: 1000 * 60 * 30,
  });
}
