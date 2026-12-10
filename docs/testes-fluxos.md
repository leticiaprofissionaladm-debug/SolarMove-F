# Roteiro de Fluxos e Testes E2E - SolarMove-F

1. **Navegacao e Filtro:** Busca textual e filtro por categoria/cor funcionando sem erros de console.
2. **Selecao de Variante:** Bloqueio de adicao acima do estoque disponivel da variante.
3. **Checkout e Frete:** Calculo de frete via API, autopreenchimento ViaCEP e envio com Idempotency-Key.
4. **Meus Pedidos:** Separacao entre abas Ativos e Cancelados, cancelamento self-service e atualizacao imediata do estoque.
