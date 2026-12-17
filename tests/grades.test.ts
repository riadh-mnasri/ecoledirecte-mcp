import { describe, expect, it } from "vitest";
import { GradesResponseSchema, toGrades } from "../src/infrastructure/grades.js";

const discipline = (id: number, moyenne?: string) => ({
  id,
  codeMatiere: "MATHS",
  discipline: "MATHÉMATIQUES",
  coef: 1,
  ...(moyenne === undefined ? {} : { moyenne, moyenneClasse: "12,10" }),
});

const response = {
  code: 200,
  data: {
    periodes: [
      { periode: "TRIMESTRE 1", ensembleMatieres: { disciplines: [discipline(1, "14,50")] } },
      { periode: "PERIODE 1", ensembleMatieres: { disciplines: [discipline(1)] } },
      { periode: "Année", ensembleMatieres: { disciplines: [discipline(1, "")] } },
    ],
    notes: [
      { id: 10, devoir: "Contrôle fractions", libelleMatiere: "MATHÉMATIQUES", date: "2026-09-17", valeur: "15", noteSur: "20", coef: "1", moyenneClasse: "11,2" },
      { id: 11, devoir: "Dictée", libelleMatiere: "FRANÇAIS", date: "2026-12-01", valeur: "8,5", noteSur: "10", coef: "2", nonSignificatif: true },
      { id: 12, devoir: "Non rendu", libelleMatiere: "FRANÇAIS", date: "2026-12-02", valeur: " ", noteSur: "20" },
    ],
  },
};

describe("toGrades", () => {
  it("accepte des périodes sans moyenne (format observé en décembre 2026)", () => {
    expect(GradesResponseSchema.safeParse(response).success).toBe(true);
  });

  it("renvoie les notes individuelles, les plus récentes d'abord, puis les moyennes disponibles", () => {
    const grades = toGrades(GradesResponseSchema.parse(response));

    expect(grades.map((g) => g.id)).toEqual(["note-11", "note-10", "TRIMESTRE 1-1"]);
    expect(grades[0]).toMatchObject({
      subject: "FRANÇAIS",
      value: "8,5",
      scale: "10",
      coefficient: "2",
      date: "2026-12-01",
      comment: "Dictée ; non significative",
    });
    expect(grades[2]).toMatchObject({ subject: "MATHÉMATIQUES (moyenne)", value: "14,50", date: "TRIMESTRE 1" });
  });

  it("tolère une réponse sans notes ni périodes", () => {
    expect(toGrades(GradesResponseSchema.parse({ data: {} }))).toEqual([]);
  });
});
