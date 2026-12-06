import { useEffect, useState } from "react";
import { profileApi, type UpsertBuyerAddressPayload } from "../../services/api/profileApi";

type Address = Pick<UpsertBuyerAddressPayload, "province" | "district" | "ward" | "ghnProvinceId" | "ghnDistrictId" | "ghnWardCode">;
type Level = "province" | "district" | "ward";
type Option = { code: string; name: string };

function AddressSelect({ level, label, parentId, value, change }: {
  level: Level;
  label: string;
  parentId?: number;
  value?: string;
  change: (option: Option | undefined) => void;
}) {
  const [result, setResult] = useState<{ key: string; options?: Option[]; error?: boolean }>();
  const [retry, setRetry] = useState(0);
  const disabled = level !== "province" && !parentId;
  const key = `${level}/${parentId ?? ""}/${retry}`;
  useEffect(() => {
    if (disabled) return;
    let active = true;
    void profileApi.getGhnAddressOptions(level, parentId)
      .then(options => { if (active) setResult({ key, options }); })
      .catch(() => { if (active) setResult({ key, error: true }); });
    return () => { active = false; };
  }, [disabled, key, level, parentId]);
  const current = result?.key === key ? result : undefined;
  return (
    <div className="ak-field">
      <label htmlFor={`ghn-${level}`}>{label}</label>
      <select
        id={`ghn-${level}`}
        className="ak-input"
        value={value ?? ""}
        disabled={disabled || !current?.options}
        required
        onChange={event => change(current?.options?.find(item => item.code === event.target.value))}
      >
        <option value="">{disabled ? "Chọn cấp trên trước" : current ? `Chọn ${label.toLowerCase()}` : "Đang tải từ GHN…"}</option>
        {current?.options?.map(item => <option key={item.code} value={item.code}>{item.name}</option>)}
      </select>
      {current?.error && <p role="alert">Không tải được danh mục GHN. <button type="button" className="text-button" onClick={() => setRetry(n => n + 1)}>Thử lại</button></p>}
    </div>
  );
}

export function GhnAddressPicker({ value, onChange }: { value: Address; onChange: (value: Address) => void }) {
  return (
    <div className="ak-form-grid-2">
      <AddressSelect level="province" label="Tỉnh / Thành phố" value={value.ghnProvinceId?.toString()}
        change={item => onChange({ province: item?.name ?? "", ghnProvinceId: item ? Number(item.code) : undefined, district: "", ward: "",
          ghnDistrictId: undefined, ghnWardCode: undefined })} />
      <AddressSelect level="district" label="Quận / Huyện" parentId={value.ghnProvinceId} value={value.ghnDistrictId?.toString()}
        change={item => onChange({ ...value, district: item?.name ?? "", ghnDistrictId: item ? Number(item.code) : undefined, ward: "", ghnWardCode: undefined })} />
      <AddressSelect level="ward" label="Phường / Xã" parentId={value.ghnDistrictId} value={value.ghnWardCode}
        change={item => onChange({ ...value, ward: item?.name ?? "", ghnWardCode: item?.code })} />
    </div>
  );
}
