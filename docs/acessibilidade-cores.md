# Acessibilidade de cores

O Locatto segue a WCAG 2.1 nível AA para cor e é pensado para quem tem daltonismo
(protanopia, deuteranopia e tritanopia).

## Regras

1. **Cor nunca é a única pista (WCAG 1.4.1).** Todo status tem ícone de forma própria e rótulo:

   | Tom | Ícone | Aparência do selo |
   |---|---|---|
   | Sucesso (`success`) | círculo com check | fundo verde suave |
   | Atenção (`warning`) | triângulo | fundo amarelo suave |
   | Em andamento (`orange`) | relógio | contorno tracejado |
   | Crítico (`danger`) | octógono | **preenchido**, texto branco |
   | Informativo (`info`) | "i" | só contorno |
   | Neutro | círculo com traço | cinza |

   Use sempre `StatusBadge` ou `ToneIcon` (em `src/components/rental-ui.tsx`) em vez de pintar texto.

2. **Contraste de texto ≥ 4.5:1 (WCAG 1.4.3).** Os tokens `--success`, `--warning`, `--danger`,
   `--info` e `--neutral-ink` são cores de texto com 5.4:1 a 9:1 sobre o card e sobre o fundo
   suave do próprio tom, nos modos claro e escuro. Para pontos e bordas use `--warning-fill`
   e `--danger-strong`.

3. **Gráficos** usam `--series-1..3` (azul, laranja, verde-água), paleta validada para os três
   tipos de daltonismo (ΔE ≥ 12 entre todos os pares). Além da cor:
   - "Previsto" tem hachura a 45° e "Repassado" hachura a 135°; "Recebido" é sólido;
   - cada mês mostra os valores ao passar o mouse ou focar com o teclado;
   - "Ver dados em tabela" abre os números completos (também lidos por leitores de tela).
   - Para uma 4ª série, não invente cor: agrupe em "Outros" ou divida em gráficos menores.

4. **Status não se confunde com série.** Verde/vermelho/amarelo ficam reservados para status;
   gráficos não os usam.
