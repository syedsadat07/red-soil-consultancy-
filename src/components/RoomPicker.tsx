// Start an interiors enquiry from one room. The names must match the scope
// choices in the enquiry form, which arrives with the room already ticked.
import Link from "next/link";

// Free photos from Unsplash (Unsplash License), for inspiration only.
const PHOTOS: Record<string, { id: string; by: string; page: string }> = {
  "Full home": { id: "1789132782888-efa718f1ccfc", by: "WE DO Interior Design & Fit Out", page: "modern-living-room-and-kitchen-interior-GVM67xMssS0" },
  "Modular kitchen": { id: "1755771984341-546c2a04f236", by: "SD Inc.", page: "modern-u-shaped-kitchen-with-sleek-cabinetry-and-appliances-OVQqxYg3Az8" },
  Wardrobes: { id: "1766245456954-4822cabf63ff", by: "Aleksandra Dementeva", page: "modern-beige-wardrobe-with-black-handles-and-round-light-miyx7TMnxy4" },
  Bedrooms: { id: "1771327811766-5f4149190b3d", by: "Anisha Deb", page: "modern-bedroom-with-a-large-window-and-wooden-accents-Vn_FGgNfivA" },
  "Living room": { id: "1758957701419-2c6e266f7988", by: "Aalo Lens", page: "modern-living-room-with-sectional-sofa-and-artwork-ugIfsN9l_q4" },
};
const src = (id: string, w: number) => `https://images.unsplash.com/photo-${id}?w=${w}&q=75&auto=format&fit=crop`;
const utm = "?utm_source=red_soil&utm_medium=referral";

// What the card says, and the matching choice in the enquiry form.
const ROOMS = [
  ["Full home", "Complete Home Interiors"], ["Modular kitchen", "Modular Kitchen"], ["Wardrobes", "Wardrobes"],
  ["Bedrooms", "Bedroom Interiors"], ["Living room", "Living Room"],
] as const;

export function RoomPicker() {
  const rooms = ROOMS;
  return (
    <div>
      <h2 className="h3">Start with one room</h2>
      <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {rooms.map(([room, scope], i) => (
          <li key={room} className={i === 0 ? "col-span-2 lg:col-span-1" : ""}>
            <Link
              href={`/free-consultation?service=home-interiors&scope=${encodeURIComponent(scope)}`}
              data-cta="room-picker"
              className="card flex h-full flex-col overflow-hidden font-semibold hover:border-ink"
            >
              {/* Decorative: the room name below is the link text. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={src(PHOTOS[room].id, 720)}
                srcSet={[360, 540, 720, 1200].map((w) => `${src(PHOTOS[room].id, w)} ${w}w`).join(", ")}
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
      <p className="mt-4 text-xs text-muted">
        Photos from <a className="underline" href={`https://unsplash.com/${utm}`} target="_blank" rel="noreferrer">Unsplash</a> by{" "}
        {rooms.map(([room], i) => (
          <span key={room}>
            <a className="underline" href={`https://unsplash.com/photos/${PHOTOS[room].page}${utm}`} target="_blank" rel="noreferrer">{PHOTOS[room].by}</a>
            {i < rooms.length - 1 ? ", " : ". "}
          </span>
        ))}
        For inspiration; not Red Soil or partner projects.
      </p>
    </div>
  );
}
