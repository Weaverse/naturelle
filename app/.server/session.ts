import type { WritableCustomerSessionManager } from "@shopify/hydrogen/customer-account";
import {
  createCookieSessionStorage,
  type Session,
  type SessionStorage,
} from "react-router";

/** Signed cookie session used by Hydrogen's Customer Account handlers. */
export class AppSession implements WritableCustomerSessionManager {
  isPending = false;
  readonly #sessionStorage: SessionStorage;
  readonly #session;
  readonly #origin: string;

  constructor(
    sessionStorage: SessionStorage,
    session: Session,
    origin: string,
  ) {
    this.#sessionStorage = sessionStorage;
    this.#session = session;
    this.#origin = origin;
  }

  static async init(request: Request, secrets: string[]) {
    const storage = createCookieSessionStorage({
      cookie: {
        name: "session",
        httpOnly: true,
        path: "/",
        sameSite: "lax",
        secure: new URL(request.url).protocol === "https:",
        secrets,
      },
    });

    const session = await storage
      .getSession(request.headers.get("Cookie"))
      .catch(() => storage.getSession());

    return new AppSession(storage, session, new URL(request.url).origin);
  }

  getSessionOrigin() {
    return this.#origin;
  }

  getSessionItem(key: string) {
    return this.#session.get(key);
  }

  removeSessionItem(key: string) {
    this.isPending = true;
    this.#session.unset(key);
  }

  setSessionItem(key: string, value: unknown) {
    this.isPending = true;
    this.#session.set(key, value);
  }

  async commit() {
    if (!this.isPending) {
      return;
    }
    this.isPending = false;
    return {
      "Set-Cookie": await this.#sessionStorage.commitSession(this.#session),
    };
  }
}
