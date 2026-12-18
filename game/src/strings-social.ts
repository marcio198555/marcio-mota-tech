// Interface texts for sharing and the winter event.
// Every key starts with 'social.' and exists in all six languages below;
// English is the master copy. Placeholders in braces, like {n}, are replaced
// at run time. These entries are merged into the main dictionaries (i18n.ts).

export const STRINGS_SOCIAL: Record<string, Record<string, string>> = {
  en: {
    'social.winter': "Winter event · until 6 January",
    'social.share.title': "Fletch 🏹 Daily challenge #{n}",
    'social.share.streak': "🔥 {n} days in a row",
    'social.share.cta': "Can you beat me?",
  },
  fr: {
    'social.winter': "Événement d'hiver · jusqu'au 6 janvier",
    'social.share.title': "Fletch 🏹 Défi du jour #{n}",
    'social.share.streak': "🔥 {n} jours de suite",
    'social.share.cta': "Tu fais mieux ?",
  },
  pt: {
    'social.winter': "Evento de inverno · até 6 de janeiro",
    'social.share.title': "Fletch 🏹 Desafio do dia #{n}",
    'social.share.streak': "🔥 {n} dias seguidos",
    'social.share.cta': "Consegues fazer melhor?",
  },
  es: {
    'social.winter': "Evento de invierno · hasta el 6 de enero",
    'social.share.title': "Fletch 🏹 Desafío del día #{n}",
    'social.share.streak': "🔥 {n} días seguidos",
    'social.share.cta': "¿Puedes superarme?",
  },
  de: {
    'social.winter': "Winter-Event · bis 6. Januar",
    'social.share.title': "Fletch 🏹 Tagesaufgabe #{n}",
    'social.share.streak': "🔥 {n} Tage in Folge",
    'social.share.cta': "Schaffst du das besser?",
  },
  it: {
    'social.winter': "Evento invernale · fino al 6 gennaio",
    'social.share.title': "Fletch 🏹 Sfida del giorno #{n}",
    'social.share.streak': "🔥 {n} giorni di fila",
    'social.share.cta': "Fai meglio di me?",
  },
};
