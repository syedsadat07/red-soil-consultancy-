// Start an interiors enquiry from one room. The names must match the scope
// choices in the enquiry form, which arrives with the room already ticked.
import Link from "next/link";

// Free photos from Unsplash (Unsplash License), for inspiration only.
const PHOTOS: Record<string, string> = {
  "Full home": "1789132782888-efa718f1ccfc", // WE DO Interior Design & Fit Out
  "Modular kitchen": "1755771984341-546c2a04f236", // SD Inc.
  Wardrobes: "1766245456954-4822cabf63ff", // Aleksandra Dementeva
  Bedrooms: "1771327811766-5f4149190b3d", // Anisha Deb
  "Living room": "1758957701419-2c6e266f7988", // Aalo Lens
};
const src = (id: string, w: number) => `https://images.unsplash.com/photo-${id}?w=${w}&q=75&auto=format&fit=crop`;

// What the card says, and the matching choice in the enquiry form.
const ROOMS = [
  ["Full home", "Complete Home Interiors"], ["Modular kitchen", "Modular Kitchen"], ["Wardrobes", "Wardrobes"],
  ["Bedrooms", "Bedroom Interiors"], ["Living room", "Living Room"],
] as const;

export function RoomPicker() {
  return (
    <div>
      <h2 className="h3">Start with one room</h2>
      <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {ROOMS.map(([room, scope], i) => (
          <li key={room} className={i === 0 ? "col-span-2 lg:col-span-1" : ""}>
            <Link
              href={`/free-consultation?service=home-interiors&scope=${encodeURIComponent(scope)}`}
              data-cta="room-picker"
              className="card flex h-full flex-col overflow-hidden font-semibold hover:border-ink"
            >
              {/* Decorative: the room name below is the link text. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={src(PHOTOS[room], 720)}
                srcSet={[360, 540, 720, 1200].map((w) => `${src(PHOTOS[room], w)} ${w}w`).join(", ")}
                sizes={i === 0 ? "(min-width: 1024px) 20vw, 100vw" : "(min-width: 1024px) 20vw, (min-width: 640px) 33vw, 50vw"}
                alt=""
                loading="lazy"
                decoding="async"
                className="h-36 w-full object-cover sm:h-40"
              />
              <span className="p-4">{room}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
