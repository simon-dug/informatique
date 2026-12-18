import { defineCollection, reference, z } from "astro:content";
import { glob } from "astro/loaders";

// ═══════════════════════════════════════════════════════════════
//  Ce fichier décrit les informations que doit contenir l'en-tête
//  (le bloc entre les --- au début) de chaque fichier Markdown.
//
//  Si tu oublies une information obligatoire, le site refusera de
//  se construire et te dira exactement quel fichier corriger.
// ═══════════════════════════════════════════════════════════════

/** ── SEMAINES DE COURS ──────────────────────────────────────── */
const semaines = defineCollection({
  loader: glob({ base: "./src/content/semaines", pattern: "**/*.md" }),
  schema: z.object({
    /** Numéro de la semaine dans l'année (1, 2, 3...). Sert au tri. */
    numero: z.number().int().positive(),
    /** Thème de la semaine. C'est le grand titre de la page. */
    theme: z.string(),
    /** Date du premier cours de la semaine. Format : 2026-09-01 */
    date: z.coerce.date(),
    /** Étape du bulletin (1, 2 ou 3). Facultatif. */
    etape: z.number().int().min(1).max(3).optional(),
    /** Une ou deux phrases affichées dans la liste des semaines. */
    resume: z.string(),
    /** Ce que l'élève doit savoir faire à la fin de la semaine. */
    objectifs: z.array(z.string()).min(1),
    /**
     * Tutoriels de référence pour cette semaine.
     * Écris le nom du fichier du tutoriel, sans le .md
     * Ex. : tutoriels: ["creer-un-dossier-dans-drive"]
     * Si le tutoriel n'existe pas, la construction du site échouera :
     * c'est voulu, ça évite les liens morts.
     */
    tutoriels: z.array(reference("tutoriels")).default([]),
    /** Liens externes utiles (vidéo, article, outil en ligne). */
    liens: z
      .array(z.object({ titre: z.string(), url: z.string().url() }))
      .default([]),
    /** true = la semaine reste invisible sur le site publié. */
    brouillon: z.boolean().default(false),
  }),
});

/** ── SÉANCES DE COURS ───────────────────────────────────────
 *  Depuis le 2026-12-17, le contenu des cours s'écrit par séance
 *  numérotée plutôt que par semaine : chaque groupe avance à son
 *  rythme, et chaque séance porte la date propre à chaque groupe.
 *  Les semaines déjà publiées restent telles quelles.
 */
const seances = defineCollection({
  loader: glob({ base: "./src/content/seances", pattern: "**/*.md" }),
  schema: z.object({
    /** Numéro de la séance (1, 2, 3...). Sert au tri. */
    numero: z.number().int().positive(),
    /** Thème de la séance. C'est le grand titre de la page. */
    theme: z.string(),
    /** Étape du bulletin (1, 2 ou 3). Facultatif. */
    etape: z.number().int().min(1).max(3).optional(),
    /**
     * Date de la séance, groupe par groupe. Facultatif.
     * Ex. :
     *   dates:
     *     "31": 2027-01-12
     *     "32": 2027-01-14
     * Un groupe absent s'affiche « à venir », pourvu qu'il ait une date
     * dans au moins une autre séance. La liste des groupes n'est écrite
     * nulle part ailleurs : elle se construit à partir de ces dates.
     */
    dates: z.record(z.string(), z.coerce.date()).default({}),
    /** Une ou deux phrases affichées dans la liste des séances. */
    resume: z.string(),
    /** Ce que l'élève doit savoir faire à la fin de la séance. */
    objectifs: z.array(z.string()).min(1),
    /**
     * Cliniques de la séance : nom de fichier de tutoriels dont l'en-tête
     * porte type: "clinique". Un nom inexistant, ou un tutoriel qui n'est
     * pas une clinique, fait échouer la construction.
     */
    cliniques: z.array(reference("tutoriels")).default([]),
    /** Tutoriels de référence, comme pour les semaines. */
    tutoriels: z.array(reference("tutoriels")).default([]),
    /** Liens externes utiles (vidéo, article, outil en ligne). */
    liens: z
      .array(z.object({ titre: z.string(), url: z.string().url() }))
      .default([]),
    /** true = la séance reste invisible sur le site publié. */
    brouillon: z.boolean().default(false),
  }),
});

/** ── TUTORIELS ──────────────────────────────────────────────── */
const tutoriels = defineCollection({
  // Le dossier « images » est exclu : ce qu'il contient n'est pas un
  // tutoriel, mais les captures d'écran appelées par les tutoriels.
  loader: glob({
    base: "./src/content/tutoriels",
    pattern: ["**/*.md", "!images/**"],
  }),
  schema: z.object({
    /** Titre du tutoriel, tel qu'il apparaît partout sur le site. */
    titre: z.string(),
    /** Une phrase qui dit à quoi sert le tutoriel. Affichée dans la liste. */
    description: z.string(),
    /**
     * Sujet du tutoriel : c'est ce qui sert de filtre sur la page
     * des tutoriels. Tu écris ce que tu veux — les filtres se
     * construisent tout seuls à partir des sujets réellement utilisés.
     * Ex. : "Suite Google", "Cybersécurité", "Modélisation 3D"
     */
    sujet: z.string(),
    /** Outils ou logiciels employés. Sert aussi à la recherche. */
    outils: z.array(z.string()).default([]),
    /** Difficulté approximative. */
    niveau: z.enum(["Débutant", "Intermédiaire", "Avancé"]).default("Débutant"),
    /** Temps approximatif. Ex. : "15 minutes" */
    duree: z.string().optional(),
    /** Date de la dernière mise à jour. Format : 2026-09-01 */
    maj: z.coerce.date(),
    /** Public visé : sert à orienter élèves et collègues. */
    pour: z.array(z.enum(["Élèves", "Enseignants"])).default(["Élèves"]),
    /**
     * Type de tutoriel. Facultatif : absent = tutoriel ordinaire.
     * "clinique" = un atelier par concept, où tout le monde passe pour
     * consolider ou pour aller plus loin. Une clinique doit alors
     * nommer son concept.
     */
    type: z.enum(["clinique"]).optional(),
    /** Le concept travaillé par une clinique. Ex. : "Les mots de passe" */
    concept: z.string().optional(),
    /** true = le tutoriel reste invisible sur le site publié. */
    brouillon: z.boolean().default(false),
  }).refine((t) => t.type !== "clinique" || Boolean(t.concept), {
    message: 'Une clinique (type: "clinique") doit aussi indiquer son concept, par exemple concept: "Les mots de passe".',
    path: ["concept"],
  }),
});

/** ── INFORMATIONS GÉNÉRALES ─────────────────────────────────── */
const infos = defineCollection({
  loader: glob({ base: "./src/content/infos", pattern: "**/*.md" }),
  schema: z.object({
    titre: z.string(),
    description: z.string(),
    /** Position dans le menu de la section (1 = en premier). */
    ordre: z.number().int().default(99),
    brouillon: z.boolean().default(false),
  }),
});

export const collections = { semaines, seances, tutoriels, infos };
