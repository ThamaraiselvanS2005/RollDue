import { tone } from "./branding";
import React, {
  useEffect,
  useRef,
  useState,
  createContext,
  useContext,
} from "react";
import {
  X,
  Plus,
  ImagePlus,
  Camera,
  Check,
  Heart,
  ArrowRight,
  ChevronRight,
  ChevronLeft,
} from "lucide-react";
export {
  Plus,
  ImagePlus,
  Camera,
  Check,
  Heart,
  ArrowRight,
  ChevronRight,
  ChevronLeft,
  useEffect,
  useRef,
  useState,
};
export const Context = createContext(),
  useApp = () => useContext(Context);
export const toggle = (a, x) =>
  a.includes(x) ? a.filter((y) => y !== x) : [...a, x];
export function B({ children, onClick, icon: I, look = "", title, ...props }) {
  return (
    <button
      type="button"
      className={look}
      title={title}
      aria-label={title}
      onClick={onClick}
      {...props}
    >
      {I && <I size={19} aria-hidden />}
      {children}
    </button>
  );
}
export function invalid(label, message) {
  const el = Array.from(document.querySelectorAll("dialog [aria-label]")).find(
    (el) => el.getAttribute("aria-label") === label,
  );
  if (el) {
    el.setCustomValidity(message);
    el.dispatchEvent(new Event("invalid", { cancelable: true }));
    el.focus();
  }
}
export function Field({ label, options, area, value, set, ...props }) {
  const [error, setError] = useState(""),
    errorId = React.useId();
  let Tag = area ? "textarea" : options ? "select" : "input";
  return (
    <label>
      {label}
      <Tag
        aria-label={label}
        {...props}
        value={value ?? ""}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        onInvalid={(e) => {
          e.preventDefault();
          setError(e.target.validationMessage);
        }}
        onChange={(e) => {
          e.target.setCustomValidity("");
          setError("");
          set(e.target.value);
        }}
      >
        {options?.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </Tag>
      {error && (
        <span id={errorId} role="alert" style={{ color: "var(--error)" }}>
          {error}
        </span>
      )}
    </label>
  );
}
export function Tick({ value, set, children }) {
  return (
    <label className="tick">
      <input type="checkbox" checked={!!value} onChange={() => set(!value)} />
      {children}
    </label>
  );
}
export function Img({ file, alt = "", ...props }) {
  let [url, set] = useState();
  useEffect(() => {
    if (!file) {
      set(null);
      return;
    }
    let u = URL.createObjectURL(file);
    set(u);
    return () => URL.revokeObjectURL(u);
  }, [file]);
  return url ? (
    <img src={url} alt={alt} {...props} />
  ) : (
    <span className="missing">Reselect photo</span>
  );
}
export function Pick({
  children,
  action,
  accept = "image/*",
  multiple,
  capture,
  look = "",
  icon = ImagePlus,
  disabled,
}) {
  let ref = useRef();
  return (
    <>
      <input
        hidden
        type="file"
        accept={accept}
        multiple={multiple}
        capture={capture}
        ref={ref}
        onChange={(ev) => {
          let a = [...ev.target.files];
          ev.target.value = "";
          if (a.length) action(multiple ? a : a[0]);
        }}
      />
      <B
        look={look}
        disabled={disabled}
        icon={icon}
        onClick={() => ref.current.click()}
      >
        {children}
      </B>
    </>
  );
}
export function Modal({ title, children }) {
  let { close, message } = useApp(),
    ref = useRef();
  useEffect(() => {
    let d = ref.current;
    const previous = document.activeElement;
    d.showModal();
    return () => {
      d.close();
      if (previous?.isConnected) previous.focus({ preventScroll: true });
    };
  }, []);
  return (
    <dialog
      aria-label={title}
      ref={ref}
      onCancel={(ev) => {
        ev.preventDefault();
        close();
      }}
    >
      <div className="row between bar">
        <h2>{title}</h2>
        <B icon={X} title="Close" onClick={close} />
      </div>
      {message && (
        <div role="status" className={"notice " + tone(message)}>
          {message}
        </div>
      )}
      {children}
    </dialog>
  );
}
export const names = (e, ids) =>
  ids
    .map((id) => e.people.find((p) => p.id === id)?.name || "Removed person")
    .join(" + ");
export function Tags({ value, set, people }) {
  return (
    <div className="row">
      {people
        .filter((p) => p.state !== "Not participating")
        .map((p) => (
          <B
            key={p.id}
            aria-pressed={value.includes(p.id)}
            onClick={() => set(toggle(value, p.id))}
          >
            {p.name}
          </B>
        ))}
    </div>
  );
}
export function Fields({ data, set, fields }) {
  return fields.map(([k, label, type, options]) => (
    <Field
      key={k}
      label={label}
      type={type}
      options={options}
      area={type === "area"}
      value={data[k]}
      set={(v) => set({ ...data, [k]: v })}
    />
  ));
}
export const find = (arr, id) => arr.find((o) => o.id === id);
export function useForm(data) {
  let [v, set] = useState(data);
  return [
    v,
    (k, x) => set((o) => ({ ...o, [k]: x })),
    (fields) => <Fields data={v} set={set} fields={fields} />,
  ];
}
