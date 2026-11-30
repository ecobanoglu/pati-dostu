import { Injectable } from "@nestjs/common"
import { type Database, listing, organization } from "@pati-dostu/db"
import { and, count, eq, isNull, sql } from "drizzle-orm"

import { InjectDb } from "../database/database.module.js"
import type { SiteStats } from "./site.dto.js"

/** Herkese açık site bilgileri (Hakkımızda sayıları). */
@Injectable()
export class SiteService {
  constructor(@InjectDb() private readonly db: Database) {}

  /** Yuvaya kavuşan dost, yayındaki ilan ve doğrulanmış kurum sayıları (silinmişler hariç). */
  async stats(): Promise<SiteStats> {
    const [[listings], [orgs]] = await Promise.all([
      this.db
        .select({
          adopted: sql<number>`(count(*) filter (where ${listing.status} = 'adopted'))::int`,
          active: sql<number>`(count(*) filter (where ${listing.status} = 'active'))::int`,
        })
        .from(listing)
        .where(isNull(listing.deletedAt)),
      this.db
        .select({ value: count() })
        .from(organization)
        .where(and(eq(organization.status, "approved"), isNull(organization.deletedAt))),
    ])
    return {
      adopted: listings?.adopted ?? 0,
      activeListings: listings?.active ?? 0,
      verifiedOrganizations: orgs?.value ?? 0,
    }
  }
}
