import { useState } from "react";
import { games } from "../games";
import type { Text } from "../core/rules";
import { backup, clock, empty, hash, restore, type Profile, type Store } from "../storage";
export function Parents({
  db,
  put,
  t,
  user,
  close,
  remove,
}: {
  db: Store;
  put: (s: Store) => void;
  t: Text;
  user: string;
  close: () => void;
  remove: (all: boolean) => void;
}) {
  const [pin, set] = useState(""),
    [ok, allow] = useState(false),
    [error, fail] = useState(false),
    [copy, preview] = useState<Profile>();
  const r = db.rules,
    person = db.people[user];
  function rules(changes: Partial<Store["rules"]>) {
    put({ ...db, rules: { ...r, ...changes } });
  }
  async function check() {
    try {
      if (r.pin && !ok) {
        if ((await hash(pin, r.pin.split(".")[0])) !== r.pin) throw Error();
      } else {
        if (!/^\d{4,8}$/.test(pin) || prompt(t("Zopakujte nový PIN", "Repeat new PIN")) !== pin)
          throw Error();
        rules({ pin: await hash(pin) });
      }
      set("");
      allow(true);
      fail(false);
    } catch {
      fail(true);
    }
  }
  function save() {
    const a = document.createElement("a");
    const blob = new Blob([backup(person)], { type: "application/json" });
    if (blob.size > 10485760) {
      alert(
        t(
          "Záloha je větší než 10 MiB. Vyber menší galerii před exportem.",
          "Backup exceeds 10 MiB. Reduce gallery size before exporting.",
        ),
      );
      return;
    }
    a.href = URL.createObjectURL(blob);
    a.download = "milion-kocek.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 3000);
  }
  const login = (
    <>
      <label>
        {r.pin && !ok ? "PIN" : t("Nový PIN (4–8 číslic)", "New PIN (4–8 digits)")}
        <input
          type="password"
          autoComplete="off"
          inputMode="numeric"
          maxLength={8}
          value={pin}
          onChange={(e) => set(e.target.value)}
        />
      </label>
      <button onClick={check}>{r.pin && !ok ? t("Odemknout", "Unlock") : t("Uložit PIN", "Save PIN")}</button>
    </>
  );
  return (
    <>
      {error && <p role="alert">{t("Zkontrolujte PIN nebo soubor.", "Check PIN or file.")}</p>}
      {!ok ? (
        <>
          {login}
          <p>
            {t("PIN chrání nastavení jen v této aplikaci.", "The PIN only protects settings in this app.")}
          </p>
        </>
      ) : (
        <>
          <label>
            {t("Denní limit v minutách (0 bez limitu)", "Daily minutes (0 unlimited)")}
            <input
              type="number"
              min={0}
              max={1440}
              value={r.limit}
              onChange={(e) => {
                const limit = Math.max(0, Math.min(1440, Math.floor(+e.target.value)));
                rules({ limit, time: limit ? r.time : {} });
              }}
            />
          </label>
          {!!r.limit && (
            <button
              onClick={() => {
                const c = clock(r, user);
                rules({ time: { ...r.time, [user]: { ...c, extra: c.extra + 600 } } });
              }}
            >
              {person?.name || t("Host", "Guest")} +10 min
            </button>
          )}
          <label>
            <input type="checkbox" checked={r.mute} onChange={() => rules({ mute: !r.mute })} />
            {t("Zakázat zvuk", "Disable audio")}
          </label>
          <label>
            <input type="checkbox" checked={r.still} onChange={() => rules({ still: !r.still })} />
            {t("Omezit pohyb", "Reduce motion")}
          </label>
          <h3>{t("Povolené hry", "Allowed games")}</h3>
          {games.map((g) => (
            <label key={g.id}>
              <input
                type="checkbox"
                checked={!r.hidden.includes(g.id)}
                onChange={() =>
                  rules({
                    hidden: r.hidden.includes(g.id)
                      ? r.hidden.filter((k) => k !== g.id)
                      : [...r.hidden, g.id],
                  })
                }
              />
              {t(...g.title)}
            </label>
          ))}
          {person && (
            <button onClick={save}>
              {t("Zálohovat", "Back up")} · {person.name}
            </button>
          )}
          <label>
            {t("Obnovit ze souboru", "Restore file")}
            <input
              type="file"
              accept=".json"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                preview(undefined);
                if (!file) return;
                if (file.size > 10485760) {
                  fail(true);
                  return;
                }
                try {
                  if (file.size > 10485760) throw Error();
                  preview(restore(await file.text()));
                  fail(false);
                } catch {
                  fail(true);
                }
              }}
            />
          </label>
          {copy && (
            <section>
              <p>
                {copy.name} · {copy.stars.length} ★ · {Object.keys(copy.saves).length}{" "}
                {t("rozehraných", "saves")}
              </p>
              <button
                onClick={() => {
                  put({ ...db, people: { ...db.people, [crypto.randomUUID()]: copy } });
                  close();
                }}
              >
                {t("Vytvořit kopii", "Make a copy")}
              </button>
              {person && (
                <button
                  onClick={() => {
                    if (confirm(t("Nahradit profil?", "Replace profile?"))) {
                      put({ ...db, people: { ...db.people, [user]: copy } });
                      close();
                    }
                  }}
                >
                  {t("Nahradit", "Replace")} {person.name}
                </button>
              )}
            </section>
          )}
          <details>
            <summary>{t("Změnit PIN a spravovat data", "Change PIN and manage data")}</summary>
            {login}
            {person && (
              <button
                onClick={() => {
                  if (confirm(t("Smazat profil?", "Delete profile?"))) remove(false);
                }}
              >
                {t("Smazat profil", "Delete profile")} · {person.name}
              </button>
            )}
            <button
              onClick={() => {
                if (confirm(t("Opravdu smazat všechna data?", "Erase all data?"))) {
                  put(empty());
                  remove(true);
                }
              }}
            >
              {t("Smazat všechna data", "Erase all data")}
            </button>
          </details>
        </>
      )}
    </>
  );
}
