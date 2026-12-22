import { PRODUCT_STATUSES, SIZES, STATUS_LABELS, type Product } from "@/data/products";
import { ActionForm } from "../ActionForm";
import { saveProductAction } from "../actions";
import { ImagesEditor } from "./ImagesEditor";
import { SaveButton } from "./SaveButton";

const rupees = (paise?: number) => (paise === undefined ? "" : String(Math.round(paise / 100)));

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="grid content-start gap-1">
      <label className="grid gap-1">
        <span className="label text-muted">{label}</span>
        {children}
      </label>
      {hint && <span className="text-[12px] text-muted">{hint}</span>}
    </div>
  );
}

/** Create or edit a design. `product` undefined = new. */
export function ProductForm({ product, nextPosition = 1 }: { product?: Product; nextPosition?: number }) {
  const p = product;
  return (
    <ActionForm action={saveProductAction} className="grid gap-8">
      {p && <input type="hidden" name="id" value={p.id} />}
      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="grid content-start gap-5">
          <Field label="Name" hint="Shown in capitals on the site, e.g. Grace Tee.">
            <input name="name" className="field" required maxLength={60} defaultValue={p?.name ?? ""} />
          </Field>
          <Field label="Name in another language (optional)" hint="Shown under the name. Leave empty for now.">
            <input name="nameNative" lang="te" className="field" maxLength={40} defaultValue={p?.nameNative ?? ""} />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Price ₹">
              <input name="price" className="field" inputMode="numeric" pattern="\d*" required defaultValue={rupees(p?.pricePaise)} />
            </Field>
            <Field label="Original price ₹" hint="Optional, shown struck through">
              <input name="compareAt" className="field" inputMode="numeric" pattern="\d*" defaultValue={rupees(p?.compareAtPaise)} />
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Status">
              <select name="status" className="field" defaultValue={p?.status ?? "hidden"}>
                {PRODUCT_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {STATUS_LABELS[s]}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Ships by (pre-orders)" hint="e.g. 20 Jan">
              <input name="shipsBy" className="field" maxLength={20} defaultValue={p?.shipsBy ?? ""} />
            </Field>
          </div>
          <fieldset className="grid gap-2">
            <legend className="label mb-1 text-muted">Sizes</legend>
            <div className="flex flex-wrap gap-2">
              {SIZES.map((s) => (
                <label key={s} className="flex min-h-11 cursor-pointer items-center gap-2 border border-line px-3 text-[13px]">
                  <input type="checkbox" name="sizes" value={s} defaultChecked={p ? p.sizes.includes(s) : s !== "XS" && s !== "3XL"} />
                  {s}
                </label>
              ))}
            </div>
            <span className="text-[12px] text-muted">How many of each: set them on the Stock page after saving.</span>
          </fieldset>
          <Field label="The story">
            <textarea name="story" className="field min-h-28" maxLength={600} defaultValue={p?.story ?? ""} />
          </Field>
          <Field label="Fabric (optional)" hint="Shown on the design page only when filled in">
            <input name="fabric" className="field" maxLength={200} defaultValue={p?.fabric ?? ""} placeholder="e.g. 180 GSM cotton, regular fit" />
          </Field>
          <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,1fr)] gap-4">
            <Field label="Web address" hint={p ? `/p/${p.slug}` : "Leave empty to make one from the name"}>
              <input name="slug" className="field" maxLength={60} defaultValue={p?.slug ?? ""} />
            </Field>
            <Field label="Order in shop" hint="Lower shows first">
              <input name="position" className="field" inputMode="numeric" pattern="\d*" defaultValue={String(p?.position ?? nextPosition)} />
            </Field>
          </div>
        </div>
        <ImagesEditor initial={p?.images ?? []} />
      </div>
      <div className="flex flex-wrap items-center gap-4 border-t border-line pt-5">
        <SaveButton>{p ? "Save changes" : "Create design"}</SaveButton>
      </div>
    </ActionForm>
  );
}
