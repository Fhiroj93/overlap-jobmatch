"use client";

import type { useAiConnect } from "@/lib/ai/session";
import { PROVIDER_LIST, PROVIDERS } from "@/lib/ai/providers";

export function ConnectPanel({ ai }: { ai: ReturnType<typeof useAiConnect> }) {
  const chosen = PROVIDERS[ai.provider];

  if (ai.session) {
    const models = ai.models.some((model) => model.id === ai.session?.model) ? ai.models : [{ id: ai.session.model, label: ai.session.model }, ...ai.models];
    return (
      <div className="connect" data-connected>
        <p className="connect-state" role="status">
          Connected to {PROVIDERS[ai.session.provider].label}
        </p>
        <label className="field">
          <span>Model</span>
          <select value={ai.session.model} onChange={(event) => ai.chooseModel(event.target.value)}>
            {models.map((model) => (
              <option key={model.id} value={model.id}>
                {model.label}
              </option>
            ))}
          </select>
        </label>
        <button type="button" className="button" data-kind="quiet" onClick={ai.disconnect}>
          Forget key
        </button>
      </div>
    );
  }

  return (
    <form
      className="connect"
      onSubmit={(event) => {
        event.preventDefault();
        void ai.submit();
      }}
    >
      <label className="field">
        <span>Provider</span>
        <select value={ai.provider} onChange={(event) => ai.setProvider(event.target.value as typeof ai.provider)}>
          {PROVIDER_LIST.map((provider) => (
            <option key={provider.id} value={provider.id}>
              {provider.label}
            </option>
          ))}
        </select>
      </label>
      {ai.provider === "custom" ? (
        <>
          <label className="field">
            <span>Address</span>
            <input type="url" value={ai.baseUrl} placeholder="http://localhost:11434/v1" onChange={(event) => ai.setBaseUrl(event.target.value)} />
          </label>
          <label className="field">
            <span>Model</span>
            <input type="text" value={ai.customModel} onChange={(event) => ai.setCustomModel(event.target.value)} />
          </label>
        </>
      ) : null}
      <label className="field">
        <span>Your key</span>
        <input type="password" autoComplete="off" spellCheck={false} value={ai.apiKey} onChange={(event) => ai.setApiKey(event.target.value)} />
      </label>
      <label className="remember">
        <input type="checkbox" checked={ai.remember} onChange={(event) => ai.setRemember(event.target.checked)} />
        Remember until I close this tab
      </label>
      <button type="submit" className="button" disabled={ai.status === "checking"}>
        {ai.status === "checking" ? "Checking the key" : "Connect"}
      </button>
      {chosen.keyUrl ? (
        <a href={chosen.keyUrl} target="_blank" rel="noreferrer">
          Get a key from {chosen.label}
        </a>
      ) : null}
      {ai.error ? (
        <div className="connect-error" role="alert">
          <p>{ai.error.message}</p>
          {ai.error.detail ? (
            <details>
              <summary>Details</summary>
              <p>{ai.error.detail}</p>
            </details>
          ) : null}
        </div>
      ) : null}
    </form>
  );
}
