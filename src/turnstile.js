const SCRIPT = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
let loading;

function load() {
  loading ||= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SCRIPT;
    script.onload = () => resolve(window.turnstile);
    script.onerror = () => {
      loading = null;
      script.remove();
      reject(new Error("Turnstile did not load"));
    };
    document.head.append(script);
  });
  return loading;
}

/**
 * Starts Cloudflare Turnstile inside `box`. It stays out of sight unless it
 * needs the visitor to do something. `form` names the form it is for. `result()` waits for it to finish, and
 * gives "" if it can't.
 */
export async function startCheck(box, siteKey, form = "contact") {
  const turnstile = await load();
  let waiting = [];
  let done = "";
  const finish = (value) => {
    done = value;
    waiting.forEach((resolve) => resolve(value));
    waiting = [];
  };
  const id = turnstile.render(box, {
    sitekey: siteKey,
    action: form,
    theme: "dark",
    appearance: "interaction-only",
    callback: finish,
    "error-callback": () => finish(""),
    "expired-callback": () => (done = ""),
  });
  return {
    result: () =>
      done
        ? Promise.resolve(done)
        : new Promise((resolve) => {
            waiting.push(resolve);
            // Long enough for someone to tick a box if they are asked to.
            setTimeout(() => resolve(done), 45_000);
          }),
    reset: () => {
      done = "";
      turnstile.reset(id);
    },
  };
}
