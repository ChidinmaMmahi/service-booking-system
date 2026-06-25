import Spinner from "./Spinner";

type Props = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  loading?: boolean;
  variant?: "primary" | "secondary" | "danger";
};

const variants = {
  primary: "bg-black text-white hover:bg-gray-800 disabled:opacity-50",
  secondary: "bg-gray-100 text-gray-700 hover:bg-gray-200 disabled:opacity-50",
  danger: "bg-red-50 text-red-600 hover:bg-red-100 disabled:opacity-50",
};

export default function Button({
  children,
  loading = false,
  variant = "primary",
  disabled,
  ...props
}: Props) {
  return (
    <button
      disabled={disabled || loading}
      className={`flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm
                  font-medium transition ${variants[variant]}`}
      {...props}
    >
      {loading && <Spinner size="sm" />}
      {children}
    </button>
  );
}
