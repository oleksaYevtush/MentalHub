import { useState } from "react";
import { useLanguage } from "../context/LanguageContext";
import { client, useAccount } from "./client";
import { labels } from "./labels";

export default function SaveCopy({ record }) {
  const user = useAccount(s => s.user);
  return user && <SaveButton key={user.id} user={user} record={record} />;
}

function SaveButton({ user, record }) {
  const { locale } = useLanguage();
  const [state, setState] = useState("");
  const text = labels[locale];

  async function save() {
    if (!window.confirm(text.confirm + "\n" + user.email)) return;
    setState("pending");
    try {
      const { error } = await client.from("personal_records")
        .upsert({ ...record, user_id: user.id }, { ignoreDuplicates: true });
      if (error) throw error;
      setState("saved");
    } catch {
      setState("error");
    }
  }
  return (
    <div className="mt-3 text-sm">
      <button className="font-semibold text-primary hover:underline" disabled={state === "pending"} onClick={save}>
        {state === "pending" ? "…" : text.save}
      </button>
      <span role="status" className="block">{text[state]}</span>
    </div>
  );
}
