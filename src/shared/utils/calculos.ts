export interface ResumoTentativas {
  tentativas: number;
  acertos: number;
  aproveitamento: number | null;
}

/**
 * Calcula aproveitamento = (soma dos acertos / soma das tentativas) * 100.
 * Retorna null quando não houver tentativas.
 */
export function calcularAproveitamento(
  acertos: number,
  tentativas: number
): number | null {
  if (tentativas <= 0) return null;
  return (acertos / tentativas) * 100;
}

export function somarAproveitamentoItens(
  itens: Array<{ tentativas: number; acertos: number }>
): ResumoTentativas {
  const tentativas = itens.reduce((acc, item) => acc + item.tentativas, 0);
  const acertos = itens.reduce((acc, item) => acc + item.acertos, 0);
  return {
    tentativas,
    acertos,
    aproveitamento: calcularAproveitamento(acertos, tentativas),
  };
}

export function formatarAproveitamento(valor: number | null): string {
  if (valor === null || Number.isNaN(valor)) return 'Sem dados';
  return `${valor.toFixed(1).replace('.', ',')}%`;
}

export function formatarDataBR(isoDate: string): string {
  if (!isoDate) return '-';
  const partes = isoDate.split('-');
  if (partes.length !== 3) return isoDate;
  return `${partes[2]}/${partes[1]}/${partes[0]}`;
}

export function formatarHoras(totalMinutos: number): string {
  const horas = totalMinutos / 60;
  return `${horas.toFixed(1).replace('.', ',')}h`;
}

export function obterDataISO(date: Date = new Date()): string {
  const ano = date.getFullYear();
  const mes = String(date.getMonth() + 1).padStart(2, '0');
  const dia = String(date.getDate()).padStart(2, '0');
  return `${ano}-${mes}-${dia}`;
}

export function subtrairDiasISO(dias: number, referencia: Date = new Date()): string {
  const copia = new Date(referencia.getFullYear(), referencia.getMonth(), referencia.getDate());
  copia.setDate(copia.getDate() - dias);
  return obterDataISO(copia);
}
