import { defineRelations } from "drizzle-orm";
import * as schema from "./schema";

export const relations = defineRelations(schema, (r) => ({
	users: {
		agencyCanvases: r.many.agencyCanvases(),
	},
	agencyCanvases: {
		user: r.one.users({
			from: r.agencyCanvases.userId,
			to: r.users.id,
		}),
		agency: r.one.agencies({
			from: r.agencyCanvases.agencyId,
			to: r.agencies.suiId,
		}),
	}
}));

