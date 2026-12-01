import { Dialog } from "@headlessui/react";
import type { CustomerAddressInput } from "@shopify/hydrogen/customer-account-api-types";
import { useTranslation } from "@weaverse/hydrogen/react-router";
import { useEffect, useState } from "react";
import {
  Form,
  useActionData,
  useNavigation,
  useOutlet,
  useOutletContext,
} from "react-router";
import { Button } from "~/components/button";
import { Checkbox } from "~/components/checkbox";
import { Input } from "~/components/input";
import { IconClose } from "../icon";
import type {
  AddressFragment,
  CustomerFragment,
} from "~/types/customer-account";

type AddressFormData = Omit<CustomerAddressInput, "countryCode"> & {
  countryCode?: string;
};

function AddressCard(props: {
  address: AddressFragment;
  defaultAddress?: boolean;
}) {
  const { t } = useTranslation();
  let { address, defaultAddress } = props;
  return (
    <div className="space-y-2 border border-bar-subtle p-5">
      {defaultAddress && (
        <div className="w-fit rounded-sm bg-label-soldout-background px-2.5 py-1 text-text-inverse">
          {t("account.defaultAddress")}
        </div>
      )}
      <p className="font-semibold">
        {address.firstName} {address.lastName}
      </p>
      <p>{address.address1}</p>
      <p>
        {address.city}, {address.countryCode}
      </p>
      <p>{address.zip}</p>
      <p></p>
      <p>{address.phoneNumber}</p>
      <div className="flex gap-1">
        <EditAddress address={address} />
        <Form id={address.id}>
          <input type="hidden" name="addressId" defaultValue={address.id} />
          <Button
            variant="link"
            formMethod="DELETE"
            type="submit"
            className="ml-2.5 p-0 font-normal"
          >
            {t("account.removeAddress")}
          </Button>
        </Form>
      </div>
    </div>
  );
}

export default function Addresses() {
  const { t } = useTranslation();
  const outlet = useOutlet();
  const { customer } = useOutletContext<{ customer: CustomerFragment }>();
  const { defaultAddress, addresses: _addresses } = customer;
  let addresses = _addresses.nodes.filter(
    (address) => address.id !== defaultAddress?.id,
  );

  // if (outlet)
  //   return (
  //     <div>
  //       <Outlet />
  //     </div>
  //   );

  return (
    <div className="account-addresses">
      <h2 className="text-xl">{t("account.addressBook")}</h2>
      <NewAddress />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <AddressCard address={defaultAddress} defaultAddress />
        {addresses.map((address) => (
          <AddressCard key={address.id} address={address} />
        ))}
      </div>
    </div>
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
    <Dialog
      open={open}
      onClose={() => {
        // This confirmation dialog must be closed with an explicit action.
      }}
      className="relative z-50"
    >
      <div className="fixed inset-0 flex w-screen items-center justify-center bg-black/60 p-4">
        <Dialog.Panel className="w-full max-w-[446px] space-y-4 rounded-xl border bg-white p-6">
          <div className="flex items-center justify-between">
            <Dialog.Title>{title}</Dialog.Title>
            <button
              type="button"
              className="-m-4 p-4 text-foreground transition"
              onClick={onClose}
              data-test="close-cart"
            >
              <IconClose aria-label={t("accessibility.close")} />
            </button>
          </div>

          {children}
        </Dialog.Panel>
      </div>
    </Dialog>
  );
}

function NewAddress() {
  const { t } = useTranslation();
  let [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <Button className="mb-5 mt-4 font-normal" onClick={() => setIsOpen(true)}>
        {t("account.addAddress")}
      </Button>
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

function EditAddress({ address }: { address: AddressFragment }) {
  const { t } = useTranslation();
  let [isOpen, setIsOpen] = useState(false);
  let onClose = () => setIsOpen(false);
  return (
    <>
      <Button
        variant="link"
        onClick={() => setIsOpen(true)}
        className="p-0 font-normal"
      >
        {t("account.editAddress")}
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
          defaultAddress={null}
        >
          {({ stateForMethod }) => (
            <div className="space-x-3 text-right">
              <Button
                disabled={stateForMethod("PUT") !== "idle"}
                variant="secondary"
                className="font-normal"
                onClick={onClose}
              >
                {t("account.cancel")}
              </Button>
              <Button
                disabled={stateForMethod("PUT") !== "idle"}
                formMethod="PUT"
                type="submit"
                className="font-normal"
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
        <div className="space-x-3 text-right">
          <Button
            disabled={stateForMethod("PUT") !== "idle"}
            variant="secondary"
            className="font-normal"
            onClick={onClose}
          >
            {t("account.cancel")}
          </Button>
          <Button
            disabled={stateForMethod("POST") !== "idle"}
            formMethod="POST"
            type="submit"
            className="font-normal"
            loading={stateForMethod("POST") !== "idle"}
          >
            {t("account.save")}
          </Button>
        </div>
      )}
    </AddressForm>
  );
}

type ActionResponse = {
  error: string | null;
  customer: CustomerFragment | null;
};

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
  const action = useActionData<ActionResponse>();
  const error = action?.error?.[0];
  const isDefaultAddress = defaultAddress?.id === addressId;
  useEffect(() => {
    if (state === "loading" && action) {
      onSucess?.();
    }
  }, [action, state, onSucess]);
  return (
    <Form id={addressId}>
      <fieldset className="space-y-3">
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
        {/* <Input
          aria-label="State/Province"
          autoComplete="address-level1"
          defaultValue={address?.zoneCode ?? ''}
          id="zoneCode"
          name="zoneCode"
          placeholder="State / Province"
          required
          type="text"
        /> */}
        <Input
          aria-label={t("account.postalCode")}
          autoComplete="postal-code"
          defaultValue={address?.zip ?? ""}
          id="zip"
          name="zip"
          placeholder={t("account.postalCode")}
          required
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
        <div className="flex gap-2">
          <Checkbox
            id="defaultAddress"
            name="defaultAddress"
            defaultChecked={isDefaultAddress}
          />
          <span>{t("account.setDefaultAddress")}</span>
        </div>
        {error ? (
          <p>
            <mark>
              <small>{error}</small>
            </mark>
          </p>
        ) : (
          <br />
        )}
        {children({
          stateForMethod: (method) => (formMethod === method ? state : "idle"),
        })}
      </fieldset>
    </Form>
  );
}
