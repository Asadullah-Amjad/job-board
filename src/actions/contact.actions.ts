"use server";

import type { ActionState } from "@/types/api.types";
import { str } from "@/lib/utils/form";
import { addContactMessage } from "@/modules/auth/auth.service";
import { publicMessage } from "@/lib/errors";

export async function sendMessageAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const name = str(fd, "name");
  const phone = str(fd, "phone");
  const jobTitle = str(fd, "jobTitle");
  const message = str(fd, "message");
  const file = fd.get("cv");
  // File na chuni ho to bhi browser 0 byte ki khali file bhejta hai, isliye size check karte hain.
  const cv = file instanceof File && file.size > 0 ? file : null;
  if (!name || !jobTitle || message.length < 10)
    return { error: "Please fill in your name, phone number, job title, and a message of at least 10 characters." };
  const digits = phone.replace(/\D/g, "").length;
  if (!/^\+?[\d\s()-]+$/.test(phone) || digits < 7 || digits > 15)
    return { error: "Please enter a valid phone number." };
  try {
    const result = await addContactMessage({ name: name.slice(0, 120), phone, jobTitle: jobTitle.slice(0, 160), message: message.slice(0, 2000), cv });
    if (result.error) return { error: result.error, code: "VALIDATION_ERROR" };
  } catch (error) {
    return { error: publicMessage(error, "Your message could not be sent. Please try again."), code: "INTERNAL_ERROR" };
  }
  return { success: "Thanks! We received your message and will reply soon." };
}
