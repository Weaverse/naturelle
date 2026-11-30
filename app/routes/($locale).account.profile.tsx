import type { CustomerUpdateInput } from "@shopify/hydrogen/customer-account-api-types";
import { useTranslation } from "@weaverse/hydrogen/react-router";
import type { CustomerFragment } from "customer-account-api.generated";
import {
  type ActionFunctionArgs,
  Form,
  type LoaderFunctionArgs,
  type MetaFunction,
  data as response,
  useActionData,
  useNavigation,
  useOutletContext,
} from "react-router";
import { CUSTOMER_UPDATE_MUTATION } from "~/graphql/customer-account/customer-update-mutation";

export type ActionResponse = {
  error: string | null;
  customer: CustomerFragment | null;
};

export const meta: MetaFunction = () => {
  return [{ title: "Profile" }];
};

export async function loader({ context }: LoaderFunctionArgs) {
  await context.customerAccount.handleAuthStatus();

  return response({});
}

export async function action({ request, context }: ActionFunctionArgs) {
  const { customerAccount } = context;

  if (request.method !== "PUT") {
    return response({ error: "Method not allowed" }, { status: 405 });
  }

  const form = await request.formData();

  try {
    const customer: CustomerUpdateInput = {};
    const validInputKeys = ["firstName", "lastName"] as const;
    for (const [key, value] of form.entries()) {
      if (!validInputKeys.includes(key as any)) {
        continue;
      }
      if (typeof value === "string" && value.length) {
        customer[key as (typeof validInputKeys)[number]] = value;
      }
    }

    // update customer and possibly password
    const { data, errors } = await customerAccount.mutate(
      CUSTOMER_UPDATE_MUTATION,
      {
        variables: {
          customer,
        },
      },
    );

    if (errors?.length) {
      throw new Error(errors[0].message);
    }

    if (!data?.customerUpdate?.customer) {
      throw new Error("Customer profile update failed.");
    }

    return response({
      error: null,
      customer: data?.customerUpdate?.customer,
    });
  } catch (error: any) {
    return response(
      { error: error.message, customer: null },
      {
        status: 400,
      },
    );
  }
}

export default function AccountProfile() {
  const { t } = useTranslation();
  const account = useOutletContext<{ customer: CustomerFragment }>();
  const { state } = useNavigation();
  const actionData = useActionData<ActionResponse>();
  const customer = actionData?.customer ?? account?.customer;

  return (
    <div className="account-profile container">
      <h2>{t("account.title")}</h2>
      <br />
      <div className="p-5 border border-bar-subtle space-y-3">
        <div className="space-y-1">
          <p>{t("account.firstName")}</p>
          <p className="font-medium">{customer.firstName}</p>
        </div>
        <div className="space-y-1">
          <p>{t("account.lastName")}</p>
          <p className="font-medium">{customer.lastName}</p>
        </div>
        <div className="space-y-1">
          <p>{t("account.email")}</p>
          <p className="font-medium">{customer.emailAddress?.emailAddress}</p>
        </div>
      </div>
      <div className="hidden">
        <Form method="PUT">
          <legend>{t("account.personalInformation")}</legend>
          <fieldset>
            <label htmlFor="firstName">{t("account.firstName")}</label>
            <input
              id="firstName"
              name="firstName"
              type="text"
              autoComplete="given-name"
              placeholder={t("account.firstName")}
              aria-label={t("account.firstName")}
              defaultValue={customer.firstName ?? ""}
              minLength={2}
            />
            <label htmlFor="lastName">{t("account.lastName")}</label>
            <input
              id="lastName"
              name="lastName"
              type="text"
              autoComplete="family-name"
              placeholder={t("account.lastName")}
              aria-label={t("account.lastName")}
              defaultValue={customer.lastName ?? ""}
              minLength={2}
            />
          </fieldset>
          {actionData?.error ? (
            <p>
              <mark>
                <small>{actionData.error}</small>
              </mark>
            </p>
          ) : (
            <br />
          )}
          <button type="submit" disabled={state !== "idle"}>
            {state !== "idle" ? t("account.updating") : t("account.update")}
          </button>
        </Form>
      </div>
    </div>
  );
}
