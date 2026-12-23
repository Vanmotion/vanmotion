import Image from "next/image";
import Link from "next/link";
import { prisma } from "@/app/lib/prisma";
import type { Language } from "@/app/language";
import {
  localizedVehicleModel,
  localizedVehicleVersion,
  localizedVehicleImageAlt,
} from "@/app/coleccion/vehicle-display";
import styles from "./home-vehicles.module.css";

export default async function HomeVehicleSelection({
  language,
}: {
  language: Language;
}) {
  if (!process.env.DATABASE_URL) return null;

  const es = language === "es";
  const path = es ? "/coleccion" : "/en-us/coleccion";

  const money = new Intl.NumberFormat(es ? "es-ES" : "en-US", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 0,
    minimumFractionDigits: 0,
  });

  try {
    const vehicles = await prisma.vehicle.findMany({
      where: {
        status: "AVAILABLE",
        price: { gt: 0 },
        images: { some: {} },
      },
      orderBy: [
        { featured: "desc" },
        { createdAt: "desc" },
      ],
      take: 3,
      include: {
        brand: true,
        images: {
          orderBy: [
            { sortOrder: "asc" },
            { createdAt: "asc" },
          ],
          take: 1,
        },
      },
    });

    const available = vehicles.filter(v => v.images[0]?.url);
    if (!available.length) return null;

    return (
      <div className={styles.selection}
        role="region" aria-labelledby="home-vehicle-title">
        <div className={styles.heading}>
          <h2 id="home-vehicle-title">
            {es ? "Vehículos disponibles" : "Available vehicles"}
          </h2>
          <Link href={path}>
            {es ? "Ver colección" : "View collection"} ↗
          </Link>
        </div>

        <div className={styles.grid}>
          {available.map(vehicle => {
            const image = vehicle.images[0];
            const name = [
              vehicle.brand.name,
              localizedVehicleModel(vehicle.model, language),
              localizedVehicleVersion(vehicle.version, language),
            ].filter(Boolean).join(" ");
            const offer = vehicle.previousPrice !== null &&
              Number(vehicle.previousPrice) > Number(vehicle.price);

            return (
              <article key={vehicle.id}>
                <Link
                  className={styles.card}
                  href={`${path}/${encodeURIComponent(vehicle.id)}`}
                >
                  <div className={styles.photo}>
                    <Image
                      src={image.url}
                      alt={image.alt
                        ? localizedVehicleImageAlt(image.alt, language)
                        : name}
                      fill
                      sizes="(max-width: 720px) 92vw, 33vw"
                    />
                  </div>
                  <span className={styles.year}>{vehicle.year}</span>
                  <h3>{name}</h3>
                  <div className={styles.bottom}>
                    <div className={styles.price}>
                      {offer && (
                        <del>{money.format(Number(vehicle.previousPrice))}</del>
                      )}
                      <strong>{money.format(Number(vehicle.price))}</strong>
                    </div>
                    <span className={styles.action}>
                      {es ? "Ver vehículo" : "View vehicle"} ↗
                    </span>
                  </div>
                </Link>
              </article>
            );
          })}
        </div>
      </div>
    );
  } catch {
    console.warn("VANMOTION: selección de vehículos no disponible.");
    return null;
  }
}
