import type { Service } from "@/types";

type Props = {
  service: Service;
  onSelect: () => void;
};

export default function ServiceCard({ service, onSelect }: Props) {
  return (
    <button
      onClick={onSelect}
      className="w-full rounded-lg border border-gray-200 bg-white p-4 text-left
                 transition hover:border-black hover:shadow-sm"
    >
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-medium text-gray-900">{service.name}</h3>
          {service.description && (
            <p className="mt-1 text-sm text-gray-500">{service.description}</p>
          )}
          <p className="mt-1 text-sm text-gray-400">{service.duration} min</p>
        </div>
        <span className="text-lg font-semibold">${service.price}</span>
      </div>
    </button>
  );
}
