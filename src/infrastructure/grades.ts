import { z } from "zod";
import type { Grade } from "../domain/types.js";

const idLike = z.union([z.string(), z.number()]).transform(String);

/**
 * Réponse de `/eleves/{id}/notes.awp`.
 * Seuls les trimestres portent une `moyenne` : les sous-périodes (PERIODE n) et l'année n'en ont pas,
 * d'où les champs optionnels. Les notes elles-mêmes sont dans `data.notes`.
 */
export const GradesResponseSchema = z.object({
  data: z.object({
    periodes: z
      .array(
        z.object({
          periode: z.string(),
          ensembleMatieres: z
            .object({
              disciplines: z
                .array(
                  z.object({
                    id: idLike,
                    discipline: z.string(),
                    moyenne: z.string().optional(),
                    moyenneClasse: z.string().optional(),
                    coef: idLike.optional(),
                  }),
                )
                .default([]),
            })
            .optional(),
        }),
      )
      .default([]),
    notes: z
      .array(
        z.object({
          id: idLike,
          devoir: z.string().optional(),
          libelleMatiere: z.string(),
          date: z.string(),
          valeur: z.string(),
          noteSur: idLike.optional(),
          coef: idLike.optional(),
          nonSignificatif: z.boolean().optional(),
          moyenneClasse: z.string().optional(),
        }),
      )
      .default([]),
  }),
});
export type GradesResponse = z.infer<typeof GradesResponseSchema>;

/** Notes individuelles d'abord (les plus récentes en tête), puis les moyennes des périodes qui en ont une. */
export function toGrades(response: GradesResponse): Grade[] {
  const notes: Grade[] = response.data.notes
    .filter((n) => n.valeur.trim() !== "")
    .map((n) => {
      const details = [
        n.devoir,
        n.moyenneClasse ? `moyenne de classe : ${n.moyenneClasse}` : undefined,
        n.nonSignificatif ? "non significative" : undefined,
      ].filter(Boolean);
      return {
        id: `note-${n.id}`,
        subject: n.libelleMatiere,
        value: n.valeur.trim(),
        scale: n.noteSur ?? "20",
        coefficient: n.coef,
        date: n.date,
        comment: details.length ? details.join(" ; ") : undefined,
      };
    })
    .sort((a, b) => b.date.localeCompare(a.date));

  const averages: Grade[] = response.data.periodes.flatMap((periode) =>
    (periode.ensembleMatieres?.disciplines ?? [])
      .filter((d) => d.moyenne !== undefined && d.moyenne !== "")
      .map((d) => ({
        id: `${periode.periode}-${d.id}`,
        subject: `${d.discipline} (moyenne)`,
        value: d.moyenne as string,
        scale: "20",
        coefficient: d.coef,
        date: periode.periode,
        comment: d.moyenneClasse ? `Moyenne de classe : ${d.moyenneClasse}` : undefined,
      })),
  );

  return [...notes, ...averages];
}
