// Typographie française : 4ᵉ et 2ᵈᵉ en exposant, pas de signe double ni de guillemet rejeté seul en début de ligne.
export const insecables = html => html.replace(/ ([:;?!»])(?=[\s<.,]|$)/g, '\u00a0$1').replace(/« /g, '«\u00a0')
  .replace(/([> \u00a0]\d)(de|re|e)(?=[ <])/g, '$1<sup>$2</sup>');
