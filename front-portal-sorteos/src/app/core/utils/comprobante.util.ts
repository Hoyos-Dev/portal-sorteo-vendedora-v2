/** Abre el comprobante de pago en una ventana que se imprime sola. */
export function abrirComprobante(ganadorId: number): void {
  window.open(`/voucher/${ganadorId}`, '_blank', 'width=800,height=600');
}
