/**
 * CSV no jeito do Excel em português: ponto e vírgula entre colunas, vírgula
 * nos centavos, data dd/mm/aaaa e a marca BOM no começo (sem ela o Excel lê
 * os acentos errado). Exportar dados, 02/12/2026.
 */
export type ValorCsv = string | number | Date | null | undefined

function campo(v: ValorCsv): string {
  if (v === null || v === undefined) return ''
  if (v instanceof Date) return `${String(v.getDate()).padStart(2, '0')}/${String(v.getMonth() + 1).padStart(2, '0')}/${v.getFullYear()}`
  if (typeof v === 'number') return (Math.round(v * 100) / 100).toFixed(2).replace('.', ',')
  return /[;"\n\r]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v
}

export function gerarCsv(linhas: ValorCsv[][]): string {
  return '﻿' + linhas.map(l => l.map(campo).join(';')).join('\r\n') + '\r\n'
}

export function baixarCsv(nome: string, linhas: ValorCsv[][]): void {
  const url = URL.createObjectURL(new Blob([gerarCsv(linhas)], { type: 'text/csv;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = nome
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 4000)
}
