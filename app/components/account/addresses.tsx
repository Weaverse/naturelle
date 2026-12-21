import { Dialog, DialogPanel, DialogTitle } from "@headlessui/react";
import type { CustomerAddressInput } from "@shopify/hydrogen/customer-account-api-types";
import { useTranslation } from "@weaverse/hydrogen/react-router";
import { useEffect, useState } from "react";
import {
  Form,
  useActionData,
  useFetcher,
  useNavigation,
  useOutletContext,
} from "react-router";
import { Button } from "~/components/button";
import { Checkbox } from "~/components/checkbox";
import { Input } from "~/components/input";
import {
  ADDRESS_ERROR_CODES,
  type AddressErrorCode,
  isAddressErrorCode,
} from "~/utils/address-errors";
import { IconClose } from "../icon";
import type {
  AddressFragment,
  CustomerFragment,
} from "~/types/customer-account";

type AddressFormData = Omit<CustomerAddressInput, "countryCode"> & {
  countryCode?: string;
};

type AddressActionResponse = {
  error?: null | string | Record<string, unknown>;
};

const ADDRESS_ERROR_TRANSLATION_KEYS = {
  [ADDRESS_ERROR_CODES.invalidCountryCode]: "account.invalidCountryCode",
} as const satisfies Record<AddressErrorCode, string>;

function AddressCard(props: {
  address: AddressFragment;
  defaultAddress?: boolean;
}) {
  const { t } = useTranslation();
  let { address, defaultAddress } = props;
  const deleteFetcher = useFetcher<AddressActionResponse>();
  const deleteError = useAddressActionError(
    deleteFetcher.data?.error,
    address.id,
  );
  const isDeleting = deleteFetcher.state !== "idle";
  return (
    <article className="flex h-full min-h-[202px] flex-col rounded-[2px] border border-border-subtle p-5">
      <div className="flex flex-1 flex-col gap-3">
        {defaultAddress && (
          <div className="w-fit rounded-sm bg-label-soldout-background px-2.5 py-1 text-sm leading-[1.6] tracking-[-0.14px] text-text-inverse">
            {t("account.defaultAddress")}
          </div>
        )}
        <div className="leading-[1.6] tracking-[-0.16px]">
          <p className="mb-2 font-semibold">
            {address.firstName} {address.lastName}
          </p>
          {address.company ? <p>{address.company}</p> : null}
          <p>{address.address1}</p>
          {address.address2 ? <p>{address.address2}</p> : null}
          <p>
            {[address.city, address.zoneCode, address.countryCode]
              .filter(Boolean)
              .join(", ")}
          </p>
          <p>{address.zip}</p>
          {address.phoneNumber ? <p>{address.phoneNumber}</p> : null}
        </div>
        <div className="mt-auto flex items-center gap-2.5 text-text-subtle">
          <EditAddress address={address} isDefault={defaultAddress} />
          {!defaultAddress ? (
            <deleteFetcher.Form method="DELETE">
              <input type="hidden" name="addressId" defaultValue={address.id} />
              <Button
                disabled={isDeleting}
                loading={isDeleting}
                variant="link"
                type="submit"
                className="h-auto p-0 font-normal text-text-subtle"
              >
                {t("account.removeAddress")}
              </Button>
            </deleteFetcher.Form>
          ) : null}
        </div>
        {deleteError ? (
          <p className="text-sm text-text-primary" role="alert">
            {deleteError}
          </p>
        ) : null}
      </div>
    </article>
  );
}

export default function Addresses() {
  const { t } = useTranslation();
  const { customer } = useOutletContext<{ customer: CustomerFragment }>();
  const { defaultAddress, addresses: _addresses } = customer;
  let addresses = _addresses.nodes.filter(
    (address) => address.id !== defaultAddress?.id,
  );

  return (
    <section className="account-addresses flex flex-col gap-4">
      <h2 className="text-[31px] leading-[1.1]">{t("account.addressBook")}</h2>
      <div className="flex flex-col items-start gap-5">
        <NewAddress />
        <div className="grid w-full grid-cols-1 gap-5 md:grid-cols-2">
          {defaultAddress && (
            <AddressCard address={defaultAddress} defaultAddress />
          )}
          {addresses.map((address) => (
            <AddressCard key={address.id} address={address} />
          ))}
        </div>
      </div>
    </section>
  );
}

function AddressPopup({
  title,
  open,
  onClose,
  children,
}: {
  title: string;
  children: React.ReactNode;
  open: boolean;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  return (
    <Dialog open={open} onClose={onClose} className="relative z-50">
      <div className="fixed inset-0 bg-text-primary/60" aria-hidden="true" />
      <div className="fixed inset-0 flex w-screen items-center justify-center overflow-y-auto p-4">
        <DialogPanel className="my-auto w-full max-w-[446px] bg-background px-6 pt-3 pb-6">
          <div className="mb-4 flex items-center gap-4">
            <DialogTitle className="flex-1 py-2.5 text-[37px] leading-[1.1]">
              {title}
            </DialogTitle>
            <button
              type="button"
              className="flex size-10 items-center justify-center"
              onClick={onClose}
            >
              <IconClose aria-label={t("accessibility.close")} />
            </button>
          </div>

          {children}
        </DialogPanel>
      </div>
    </Dialog>
  );
}

function NewAddress() {
  const { t } = useTranslation();
  let [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setIsOpen(true)}>{t("account.addAddress")}</Button>
      <AddressPopup
        title={t("account.addAddress")}
        open={isOpen}
        onClose={() => setIsOpen(false)}
      >
        <NewAddressForm onClose={() => setIsOpen(false)} />
      </AddressPopup>
    </>
  );
}

function EditAddress({
  address,
  isDefault,
}: {
  address: AddressFragment;
  isDefault?: boolean;
}) {
  const { t } = useTranslation();
  let [isOpen, setIsOpen] = useState(false);
  let onClose = () => setIsOpen(false);
  return (
    <>
      <Button
        variant="link"
        onClick={() => setIsOpen(true)}
        className="h-auto p-0 font-normal text-text-subtle underline underline-offset-2"
      >
        {t("account.edit")}
      </Button>
      <AddressPopup
        title={t("account.editAddress")}
        open={isOpen}
        onClose={onClose}
      >
        <AddressForm
          addressId={address.id}
          address={address}
          onSucess={onClose}
          defaultAddress={isDefault ? address : null}
        >
          {({ stateForMethod }) => (
            <div className="flex justify-end gap-3 pt-2.5">
              <Button
                disabled={stateForMethod("PUT") !== "idle"}
                variant="secondary"
                type="button"
                onClick={onClose}
              >
                {t("account.cancel")}
              </Button>
              <Button
                disabled={stateForMethod("PUT") !== "idle"}
                formMethod="PUT"
                type="submit"
                loading={stateForMethod("PUT") !== "idle"}
              >
                {t("account.save")}
              </Button>
            </div>
          )}
        </AddressForm>
      </AddressPopup>
    </>
  );
}

function NewAddressForm({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const newAddress: AddressFormData = {
    address1: "",
    address2: "",
    city: "",
    company: "",
    countryCode: "",
    firstName: "",
    lastName: "",
    phoneNumber: "",
    zoneCode: "",
    zip: "",
  };

  return (
    <AddressForm
      addressId={"NEW_ADDRESS_ID"}
      address={newAddress}
      onSucess={onClose}
      defaultAddress={null}
    >
      {({ stateForMethod }) => (
        <div className="flex justify-end gap-3 pt-2.5">
          <Button
            disabled={stateForMethod("POST") !== "idle"}
            variant="secondary"
            type="button"
            onClick={onClose}
          >
            {t("account.cancel")}
          </Button>
          <Button
            disabled={stateForMethod("POST") !== "idle"}
            formMethod="POST"
            type="submit"
            loading={stateForMethod("POST") !== "idle"}
          >
            {t("account.save")}
          </Button>
        </div>
      )}
    </AddressForm>
  );
}

export function AddressForm({
  addressId,
  address,
  defaultAddress,
  onSucess,
  children,
}: {
  addressId: AddressFragment["id"];
  address: AddressFormData;
  defaultAddress: CustomerFragment["defaultAddress"];
  onSucess?: () => void;
  children: (props: {
    stateForMethod: (
      method: "PUT" | "POST" | "DELETE",
    ) => ReturnType<typeof useNavigation>["state"];
  }) => React.ReactNode;
}) {
  const { t } = useTranslation();
  const { state, formMethod } = useNavigation();
  const action = useActionData<AddressActionResponse>();
  const error = useAddressActionError(action?.error, addressId);
  const isDefaultAddress = defaultAddress?.id === addressId;
  useEffect(() => {
    if (state === "loading" && action && !error) {
      onSucess?.();
    }
  }, [action, error, state, onSucess]);
  return (
    <Form id={addressId}>
      <fieldset className="flex flex-col gap-3 [&_input]:rounded-xl [&_input]:bg-background-basic">
        <input type="hidden" name="addressId" defaultValue={addressId} />
        <Input
          aria-label={t("account.firstName")}
          autoComplete="given-name"
          defaultValue={address?.firstName ?? ""}
          id="firstName"
          name="firstName"
          placeholder={t("account.firstName")}
          required
          type="text"
        />
        <Input
          aria-label={t("account.lastName")}
          autoComplete="family-name"
          defaultValue={address?.lastName ?? ""}
          id="lastName"
          name="lastName"
          placeholder={t("account.lastName")}
          required
          type="text"
        />
        <Input
          aria-label={t("account.company")}
          autoComplete="organization"
          defaultValue={address?.company ?? ""}
          id="company"
          name="company"
          placeholder={t("account.company")}
          type="text"
        />
        <Input
          aria-label={t("account.addressLine1")}
          autoComplete="address-line1"
          defaultValue={address?.address1 ?? ""}
          id="address1"
          name="address1"
          placeholder={`${t("account.addressLine1")}*`}
          required
          type="text"
        />
        <Input
          aria-label={t("account.addressLine2")}
          autoComplete="address-line2"
          defaultValue={address?.address2 ?? ""}
          id="address2"
          name="address2"
          placeholder={t("account.addressLine2")}
          type="text"
        />
        <Input
          aria-label={t("account.city")}
          autoComplete="address-level2"
          defaultValue={address?.city ?? ""}
          id="city"
          name="city"
          placeholder={t("account.city")}
          required
          type="text"
        />
        <Input
          aria-label={t("account.stateProvinceCode")}
          autoComplete="address-level1"
          autoCapitalize="characters"
          defaultValue={address?.zoneCode ?? ""}
          id="zoneCode"
          name="zoneCode"
          placeholder={t("account.stateProvinceCode")}
          type="text"
        />
        <Input
          aria-label={t("account.postalCode")}
          autoComplete="postal-code"
          defaultValue={address?.zip ?? ""}
          id="zip"
          name="zip"
          placeholder={t("account.postalCode")}
          type="text"
        />
        <Input
          aria-label={t("account.country")}
          autoComplete="country"
          defaultValue={address?.countryCode ?? ""}
          id="countryCode"
          name="countryCode"
          placeholder={t("account.country")}
          required
          type="text"
          maxLength={2}
        />
        <Input
          aria-label={t("account.phoneNumber")}
          autoComplete="tel"
          defaultValue={address?.phoneNumber ?? ""}
          id="phoneNumber"
          name="phoneNumber"
          placeholder={t("account.phoneNumber")}
          pattern="^\+?[1-9]\d{3,14}$"
          type="tel"
        />
        <label className="flex items-center gap-2.5">
          <Checkbox
            disabled={isDefaultAddress}
            id="defaultAddress"
            name="defaultAddress"
            defaultChecked={isDefaultAddress}
          />
          <span>{t("account.setDefaultAddress")}</span>
        </label>
        {error ? (
          <p className="text-sm text-text-primary" role="alert">
            {error}
          </p>
        ) : null}
        {children({
          stateForMethod: (method) => (formMethod === method ? state : "idle"),
        })}
      </fieldset>
    </Form>
  );
}

function getAddressActionError(
  error: AddressActionResponse["error"],
  addressId: string,
) {
  if (!error) {
    return null;
  }
  if (typeof error === "string") {
    return error;
  }

  const addressError = error[addressId];
  return typeof addressError === "string" ? addressError : null;
}

function useAddressActionError(
  error: AddressActionResponse["error"],
  addressId: string,
) {
  const { t } = useTranslation();
  const actionError = getAddressActionError(error, addressId);

  if (!actionError || !isAddressErrorCode(actionError)) {
    return actionError;
  }

  return t(ADDRESS_ERROR_TRANSLATION_KEYS[actionError]);
}
