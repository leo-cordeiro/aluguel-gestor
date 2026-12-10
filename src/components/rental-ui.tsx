import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { toast } from "sonner";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Bell,
  CalendarClock,
  Check,
  CircleCheck,
  CircleMinus,
  Clock,
  ChevronDown,
  Command,
  Download,
  FileText,
  HelpCircle,
  Info as InfoIcon,
  Menu,
  MoreHorizontal,
  OctagonAlert,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  TriangleAlert,
  X,
} from "lucide-react";
import {
  ChargeIcon,
  ContractIcon,
  DocumentIcon,
  LandlordIcon,
  MaintenanceIcon,
  OverviewIcon,
  PaymentIcon,
  PropertyIcon,
  ReportIcon,
  TenantIcon,
  TransferIcon,
} from "@/icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { charges, contracts, maintenance, properties, transferRows } from "@/lib/rental-data";

const nav = [
  ["/", "Visão geral", OverviewIcon],
  ["/properties", "Imóveis", PropertyIcon],
  ["/contracts", "Contratos", ContractIcon],
  ["/charges", "Cobranças", ChargeIcon],
  ["/payments", "Pagamentos", PaymentIcon],
  ["/transfers", "Repasses", TransferIcon],
  ["/maintenance", "Manutenções", MaintenanceIcon],
  ["/landlords", "Proprietários", LandlordIcon],
  ["/tenants", "Inquilinos", TenantIcon],
  ["/documents", "Documentos", DocumentIcon],
  ["/reports", "Relatórios", ReportIcon],
  ["/settings", "Configurações", Settings],
] as const;

const statusTone: Record<string, string> = {
  Ocupado: "success",
  Ativo: "success",
  Pago: "success",
  Pronto: "success",
  Concluído: "success",
  Disponível: "info",
  Novo: "info",
  Processando: "info",
  "Contrato encerrando": "warning",
  "Renovação próxima": "warning",
  "Renovação pendente": "warning",
  Pendente: "warning",
  "Aguardando aprovação": "warning",
  Manutenção: "orange",
  "Em andamento": "orange",
  "Problema no pagamento": "danger",
  Atrasado: "danger",
  Expirado: "danger",
  Bloqueado: "danger",
  Falhou: "danger",
  "Pronto para repasse": "success",
  "Em validação": "info",
  Agendado: "info",
  Cancelado: "neutral",
};

// Cada tom de status tem um ícone de forma diferente, para que o significado não dependa
// só da cor (WCAG 1.4.1 · daltonismo): círculo com check, triângulo, octógono, "i", relógio.
const toneIcon = {
  success: CircleCheck,
  warning: TriangleAlert,
  orange: Clock,
  danger: OctagonAlert,
  info: InfoIcon,
  neutral: CircleMinus,
} as const;

export function ToneIcon({ tone, className }: { tone?: string | undefined; className?: string }) {
  const Icon = toneIcon[tone as keyof typeof toneIcon] ?? CircleMinus;
  return <Icon aria-hidden className={className} />;
}

export function StatusBadge({ children }: { children: string }) {
  const tone = statusTone[children] ?? "neutral";
  return (
    <span className={cn("status", `status-${tone}`)}>
      <ToneIcon tone={tone} className="status-icon" />
      {children}
    </span>
  );
}

export function PageHeader({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children?: ReactNode;
}) {
  return (
    <div className="page-header">
      <div>
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      <div className="page-actions">{children}</div>
    </div>
  );
}

export function Kpi({
  label,
  value,
  detail,
  tone,
}: {
  label: string;
  value: string;
  detail?: string;
  tone?: "danger" | "success";
}) {
  return (
    <div className="kpi">
      <div className="kpi-label">
        {label}
        <MoreHorizontal size={16} />
      </div>
      <strong
        className={cn(
          "kpi-value",
          tone === "danger" && "text-danger",
          tone === "success" && "text-success",
        )}
      >
        {tone && <ToneIcon tone={tone} className="kpi-tone-icon" />}
        {value}
      </strong>
      {detail && <small>{detail}</small>}
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const [menu, setMenu] = useState(false);
  const [search, setSearch] = useState(false);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setSearch(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  return (
    <div className="app-shell">
      {menu && <button aria-label="Fechar menu" className="scrim" onClick={() => setMenu(false)} />}
      <aside className={cn("sidebar", menu && "sidebar-open")}>
        <div className="brand">
          <span className="brand-mark">
            <PropertyIcon />
          </span>
          <span>
            <b>Locatto</b>
            <small>Gestão de locações</small>
          </span>
          <Button
            variant="ghost"
            size="icon"
            className="mobile-close"
            onClick={() => setMenu(false)}
          >
            <X />
          </Button>
        </div>
        <nav aria-label="Navegação principal">
          {nav.map(([to, label, Icon]) => (
            <Link
              key={to}
              to={to}
              activeOptions={{ exact: to === "/" }}
              activeProps={{ className: "nav-active" }}
              onClick={() => setMenu(false)}
            >
              <Icon />
              {label}
            </Link>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <a href="mailto:suporte@locatto.com.br">
            <HelpCircle />
            Ajuda
          </a>
          <Link to="/notifications">
            <Bell />
            Notificações<span className="nav-count">6</span>
          </Link>
          <div className="profile">
            <span className="avatar">CM</span>
            <span>
              <b>Carlos Martins</b>
              <small>Administrador</small>
            </span>
            <ChevronDown />
          </div>
        </div>
      </aside>
      <div className="workspace">
        <header className="topbar">
          <Button
            variant="ghost"
            size="icon"
            className="menu-trigger"
            onClick={() => setMenu(true)}
            aria-label="Abrir menu"
          >
            <Menu />
          </Button>
          <button className="global-search" onClick={() => setSearch(true)}>
            <Search />
            Buscar imóveis, contratos, pessoas…<kbd>⌘ K</kbd>
          </button>
          <div className="top-actions">
            <QuickNew />
            <Button variant="ghost" size="icon" asChild>
              <Link to="/notifications" aria-label="Notificações">
                <Bell />
                <span className="notification-pip" />
              </Link>
            </Button>
            <span className="top-avatar">CM</span>
          </div>
        </header>
        <main>{children}</main>
      </div>
      <nav className="mobile-nav">
        {nav.slice(0, 5).map(([to, label, Icon]) => (
          <Link
            key={to}
            to={to}
            activeOptions={{ exact: to === "/" }}
            activeProps={{ className: "nav-active" }}
          >
            <Icon />
            <span>{label}</span>
          </Link>
        ))}
      </nav>
      <SearchDialog open={search} onOpenChange={setSearch} />
    </div>
  );
}

function QuickNew() {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button>
          <Plus />
          Novo
          <ChevronDown />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuItem asChild>
          <Link to="/properties/new">Novo imóvel</Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link to="/contracts">Novo contrato</Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link to="/charges">Nova cobrança</Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link to="/landlords">Novo proprietário</Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link to="/tenants">Novo inquilino</Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link to="/maintenance">Nova manutenção</Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function SearchDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  const [q, setQ] = useState("");
  const result = (type: string, title: string, sub: string) => (
    <>
      <span className="result-icon">
        <Search />
      </span>
      <span>
        <small>{type}</small>
        <b>{title}</b>
        <em>{sub}</em>
      </span>
      <ArrowRight />
    </>
  );
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="search-dialog">
        <DialogHeader>
          <DialogTitle className="sr-only">Busca global</DialogTitle>
          <DialogDescription className="sr-only">Busque em todo o portfólio</DialogDescription>
        </DialogHeader>
        <div className="search-input">
          <Search />
          <input
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Busque por imóvel, pessoa, contrato ou cobrança"
          />
          <kbd>ESC</kbd>
        </div>
        <div className="search-results">
          {!q ? (
            <div className="search-empty">
              <Command />
              <p>Digite para buscar em todo o portfólio</p>
            </div>
          ) : (
            <>
              <Link
                to="/properties/$propertyId"
                params={{ propertyId: "apt-302" }}
                onClick={() => onOpenChange(false)}
              >
                {result("Imóvel", "Apartamento 302", "Savassi · Belo Horizonte")}
              </Link>
              <Link
                to="/contracts/$contractId"
                params={{ contractId: "48291" }}
                onClick={() => onOpenChange(false)}
              >
                {result("Contrato", "Contrato #48291", "Roberto Almeida · Ativo")}
              </Link>
              <Link to="/tenants" onClick={() => onOpenChange(false)}>
                {result("Inquilino", "Roberto Almeida", "CPF •••.582.746-••")}
              </Link>
              <Link
                to="/charges/$chargeId"
                params={{ chargeId: "92831" }}
                onClick={() => onOpenChange(false)}
              >
                {result("Cobrança", "Outubro 2026 · R$ 4.105", "Vence em 10 out")}
              </Link>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

// Séries do gráfico financeiro. Cores em --series-1..3 (paleta segura para daltonismo);
// os valores também aparecem no tooltip de cada mês e em "Ver dados em tabela".
const chartSeries = [
  { key: "e", label: "Previsto", className: "series-expected" },
  { key: "r", label: "Recebido", className: "series-received" },
  { key: "t", label: "Repassado", className: "series-transferred" },
] as const;

export function Dashboard() {
  const data = [
    { m: "Abr", e: 205, r: 196, t: 181 },
    { m: "Mai", e: 216, r: 204, t: 190 },
    { m: "Jun", e: 224, r: 216, t: 198 },
    { m: "Jul", e: 231, r: 218, t: 203 },
    { m: "Ago", e: 238, r: 226, t: 210 },
    { m: "Set", e: 248, r: 210, t: 184 },
  ];
  return (
    <AppShell>
      <PageHeader
        title="Bom dia, Carlos"
        subtitle="Veja o que está acontecendo na sua carteira de locações hoje."
      >
        <Button variant="outline">
          <Download />
          Exportar resumo
        </Button>
      </PageHeader>
      <section className="kpi-grid kpi-grid-7">
        <Kpi label="Imóveis geridos" value="1.248" detail="+12 este mês" />
        <Kpi label="Ocupados" value="1.186" detail="95% da carteira" tone="success" />
        <Kpi label="Vagos" value="62" detail="5% da carteira" />
        <Kpi label="Aluguel mensal" value="R$ 2,48 mi" detail="Receita contratada" />
        <Kpi label="A receber" value="R$ 248 mil" detail="Neste ciclo" />
        <Kpi label="Em atraso" value="R$ 27,4 mil" detail="8 cobranças" tone="danger" />
        <Kpi label="A repassar" value="R$ 1,84 mi" detail="Disponível" />
      </section>
      <section className="section">
        <SectionTitle
          title="Precisa da sua atenção"
          subtitle="Prioridades ordenadas por impacto e prazo"
        />
        <div className="attention-grid">
          <Attention
            tone="danger"
            icon={<ChargeIcon />}
            title="8 pagamentos em atraso"
            detail="R$ 27.400 pendentes"
            to="/charges"
            action="Ver cobranças"
          />
          <Attention
            tone="warning"
            icon={<CalendarClock />}
            title="18 contratos vencem em 60 dias"
            detail="R$ 54.800 em aluguel mensal"
            to="/contracts"
            action="Ver contratos"
          />
          <Attention
            tone="warning"
            icon={<ArrowRight />}
            title="12 reajustes próximos"
            detail="7 usam IGP-M e 5 usam IPCA"
            to="/contracts"
            action="Revisar reajustes"
          />
          <Attention
            tone="orange"
            icon={<MaintenanceIcon />}
            title="7 manutenções aguardam aprovação"
            detail="R$ 8.460 em orçamentos"
            to="/maintenance"
            action="Ver solicitações"
          />
        </div>
      </section>
      <div className="dashboard-grid">
        <section className="panel financial-panel">
          <SectionTitle
            title="Visão financeira mensal"
            subtitle="Valores em milhares de reais"
            action={
              <select aria-label="Período">
                <option>Últimos 6 meses</option>
                <option>2026</option>
              </select>
            }
          />
          <div className="chart-legend" aria-hidden>
            {chartSeries.map((s) => (
              <span key={s.key}>
                <i className={cn("legend", s.className)} />
                {s.label}
              </span>
            ))}
          </div>
          <div
            className="chart"
            role="group"
            aria-label="Visão financeira mensal, em milhares de reais"
          >
            {data.map((d) => (
              <div
                className="chart-col"
                key={d.m}
                tabIndex={0}
                aria-label={`${d.m}: ${chartSeries.map((s) => `${s.label} R$ ${d[s.key]} mil`).join(", ")}`}
              >
                <div className="bars" aria-hidden>
                  {chartSeries.map((s) => (
                    <i
                      key={s.key}
                      style={{ height: `${d[s.key] / 2.6}px` }}
                      className={cn("bar", s.className)}
                    />
                  ))}
                </div>
                <span aria-hidden>{d.m}</span>
                <div className="chart-tip" aria-hidden>
                  <b>{d.m}</b>
                  {chartSeries.map((s) => (
                    <span key={s.key}>
                      <i className={cn("legend", s.className)} />
                      {s.label}
                      <b>R$ {d[s.key]} mil</b>
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <details className="chart-table">
            <summary>Ver dados em tabela</summary>
            <table>
              <caption className="sr-only">Visão financeira mensal, em milhares de reais</caption>
              <thead>
                <tr>
                  <th scope="col">Mês</th>
                  {chartSeries.map((s) => (
                    <th scope="col" key={s.key}>
                      {s.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.map((d) => (
                  <tr key={d.m}>
                    <th scope="row">{d.m}</th>
                    {chartSeries.map((s) => (
                      <td key={s.key}>R$ {d[s.key]} mil</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </details>
        </section>
        <section className="panel activity">
          <SectionTitle
            title="Atividade recente"
            action={
              <Button variant="ghost" size="sm">
                Ver tudo
              </Button>
            }
          />
          {[
            ["Pagamento recebido", "R$ 4.105 · Apartamento 302", "Há 12 min"],
            ["Contrato renovado", "Casa 18 · Ana Beatriz Costa", "Há 48 min"],
            ["Manutenção aprovada", "Hidráulica · R$ 380", "Há 2 h"],
            ["Repasse concluído", "Mariana Silva · R$ 22.928", "Há 3 h"],
            ["Imóvel cadastrado", "Apartamento 704 · Savassi", "Ontem"],
          ].map((x, i) => (
            <div className="activity-row" key={x[0]}>
              <span className={cn("activity-icon", i === 0 || i === 3 ? "positive" : "")}>
                {i === 2 ? <MaintenanceIcon /> : i === 1 ? <ContractIcon /> : <Check />}
              </span>
              <div>
                <b>{x[0]}</b>
                <p>{x[1]}</p>
              </div>
              <small>{x[2]}</small>
            </div>
          ))}
        </section>
      </div>
      <section className="section">
        <SectionTitle title="Visão da carteira" />
        <div className="metric-strip">
          {[
            ["Taxa de ocupação", "95,0%", "+0,8 p.p."],
            ["Taxa de vacância", "5,0%", "−0,8 p.p."],
            ["Aluguel médio", "R$ 2.086", "+4,2%"],
            ["Duração média", "26 meses", "Estável"],
            ["Taxa de renovação", "84%", "+3,1 p.p."],
            ["Inadimplência", "1,1%", "−0,3 p.p."],
          ].map((x) => (
            <div key={x[0]}>
              <span>{x[0]}</span>
              <b>{x[1]}</b>
              <small>{x[2]}</small>
            </div>
          ))}
        </div>
      </section>
    </AppShell>
  );
}

export function SectionTitle({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <div className="section-title">
      <div>
        <h2>{title}</h2>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}
const attentionLabel: Record<string, string> = {
  danger: "Urgente",
  warning: "Atenção",
  orange: "Aguardando você",
};

function Attention({
  tone,
  icon,
  title,
  detail,
  to,
  action,
}: {
  tone: string;
  icon: ReactNode;
  title: string;
  detail: string;
  to: "/charges" | "/contracts" | "/maintenance";
  action: string;
}) {
  return (
    <div className={cn("attention", `attention-${tone}`)}>
      <span className="attention-icon">{icon}</span>
      <div>
        <span className={cn("attention-tag", `status-${tone}`)}>
          <ToneIcon tone={tone} />
          {attentionLabel[tone] ?? "Atenção"}
        </span>
        <b>{title}</b>
        <p>{detail}</p>
        <Link to={to}>
          {action}
          <ArrowRight />
        </Link>
      </div>
    </div>
  );
}

export function ListingPage({
  type,
}: {
  type: "properties" | "contracts" | "charges" | "payments" | "transfers" | "maintenance";
}) {
  const config = {
    properties: ["Imóveis", "Gerencie todos os imóveis da sua carteira de locações.", properties],
    contracts: ["Contratos de locação", "Acompanhe vigências, reajustes e renovações.", contracts],
    charges: ["Cobranças", "Monitore cobranças previstas, geradas e recebidas.", charges],
    payments: ["Pagamentos", "Concilie recebimentos e mantenha os repasses em dia.", charges],
    transfers: [
      "Repasses aos proprietários",
      "Acompanhe quanto cada proprietário deve receber.",
      transferRows,
    ],
    maintenance: [
      "Solicitações de manutenção",
      "Acompanhe aprovações, prestadores e custos.",
      maintenance,
    ],
  } as const;
  const [title, sub, rows] = config[type];
  const [query, setQuery] = useState("");
  const filtered = rows.filter((r) =>
    JSON.stringify(r).toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <AppShell>
      <PageHeader title={title} subtitle={sub}>
        {type === "properties" ? (
          <Button asChild>
            <Link to="/properties/new">
              <Plus />
              Adicionar imóvel
            </Link>
          </Button>
        ) : (
          <Button>
            <Plus />
            Novo registro
          </Button>
        )}
      </PageHeader>
      {type !== "properties" && <KpisFor type={type} />}
      <div className="toolbar">
        <div className="table-search">
          <Search
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            className="pl-9"
            aria-label="Buscar nesta área"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              type === "properties"
                ? "Buscar por endereço, proprietário, inquilino ou código"
                : "Buscar nesta área"
            }
          />
        </div>
        <Button variant="outline">
          Status
          <ChevronDown />
        </Button>
        <Button variant="outline">
          Período
          <ChevronDown />
        </Button>
        <Button variant="outline">
          Mais filtros
          <ChevronDown />
        </Button>
      </div>
      <div className="data-panel">
        <div className="desktop-table">
          <ListingTable type={type} rows={filtered} />
        </div>
        <div className="mobile-cards">
          {filtered.map((r, i) => (
            <MobileRecord key={i} type={type} row={r} />
          ))}
        </div>
        <div className="table-footer">
          <span>
            Mostrando {filtered.length} de{" "}
            {type === "properties" ? 1248 : type === "contracts" ? 1186 : 48} resultados
          </span>
          <div>
            <Button size="sm" variant="outline" disabled>
              Anterior
            </Button>
            <Button size="sm" variant="outline">
              Próxima
            </Button>
          </div>
        </div>
      </div>
    </AppShell>
  );
}

function KpisFor({ type }: { type: string }) {
  const map: Record<string, Array<[string, string]>> = {
    contracts: [
      ["Ativos", "1.186"],
      ["Vencem em 30 dias", "8"],
      ["Vencem em 60 dias", "18"],
      ["Renovação pendente", "12"],
    ],
    charges: [
      ["Previsto", "R$ 2,48 mi"],
      ["Gerado", "R$ 2,43 mi"],
      ["Recebido", "R$ 2,10 mi"],
      ["Em atraso", "R$ 27,4 mil"],
    ],
    payments: [
      ["Previsto", "R$ 2,48 mi"],
      ["Recebido", "R$ 2,10 mi"],
      ["Pendente", "R$ 342 mil"],
      ["Em atraso", "R$ 27,4 mil"],
    ],
    transfers: [
      ["Disponível para repasse", "R$ 1,84 mi"],
      ["Repassado", "R$ 1,62 mi"],
      ["Pendente", "R$ 220 mil"],
    ],
    maintenance: [
      ["Abertas", "27"],
      ["Aguardam aprovação", "7"],
      ["Em andamento", "12"],
      ["Concluídas", "48"],
    ],
  };
  return (
    <section className="kpi-grid">
      {(map[type] ?? []).map(([label, value]) => (
        <Kpi key={label} label={label} value={value} />
      ))}
    </section>
  );
}
function ListingTable({ type, rows }: { type: string; rows: any[] }) {
  const heads =
    type === "properties"
      ? [
          "Imóvel",
          "Proprietário",
          "Inquilino",
          "Status",
          "Aluguel",
          "Contrato",
          "Próx. pagamento",
          "",
        ]
      : type === "contracts"
        ? [
            "Contrato",
            "Imóvel",
            "Inquilino",
            "Aluguel",
            "Início",
            "Término",
            "Status",
            "Próxima ação",
          ]
        : type === "transfers"
          ? [
              "Proprietário",
              "Imóveis",
              "Aluguel bruto",
              "Despesas",
              "Taxa",
              "Repasse líquido",
              "Status",
              "",
            ]
          : type === "maintenance"
            ? [
                "Solicitação",
                "Imóvel",
                "Inquilino",
                "Categoria",
                "Custo",
                "Status",
                "Criada em",
                "",
              ]
            : [
                type === "payments" ? "Pagamento" : "Inquilino",
                "Imóvel",
                "Referência",
                "Vencimento",
                "Valor",
                "Status",
                "Pagamento",
                "",
              ];
  return (
    <table>
      <thead>
        <tr>
          {heads.map((h) => (
            <th key={h}>{h}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((r: any, i) => (
          <tr
            key={i}
            onClick={() => {
              location.href =
                type === "properties"
                  ? `/properties/${r.id}`
                  : type === "contracts"
                    ? `/contracts/${r.id}`
                    : type === "charges" || type === "payments"
                      ? `/charges/${r.id}`
                      : type === "transfers"
                        ? "/transfers/mariana-silva"
                        : type === "maintenance"
                          ? `/maintenance/${r.id}`
                          : "#";
            }}
          >
            {type === "properties" ? (
              <>
                <td>
                  <b>{r.name}</b>
                  <small>
                    {r.address}
                    <br />
                    {r.area}
                  </small>
                </td>
                <td>{r.owner}</td>
                <td>{r.tenant}</td>
                <td>
                  <StatusBadge>{r.status}</StatusBadge>
                </td>
                <td>
                  <b>{r.rent}</b>
                </td>
                <td>{r.contract}</td>
                <td>{r.next}</td>
              </>
            ) : type === "contracts" ? (
              <>
                <td>
                  <b>#{r.id}</b>
                </td>
                <td>{r.property}</td>
                <td>{r.tenant}</td>
                <td>
                  <b>{r.rent}</b>
                </td>
                <td>{r.start}</td>
                <td>{r.end}</td>
                <td>
                  <StatusBadge>{r.status}</StatusBadge>
                </td>
                <td className="action-cell">{r.action}</td>
              </>
            ) : type === "transfers" ? (
              <>
                <td>
                  <b>{r.owner}</b>
                </td>
                <td>{r.properties}</td>
                <td>{r.gross}</td>
                <td>{r.expenses}</td>
                <td>{r.fee}</td>
                <td>
                  <b>{r.net}</b>
                </td>
                <td>
                  <StatusBadge>{r.status}</StatusBadge>
                </td>
              </>
            ) : type === "maintenance" ? (
              <>
                <td>
                  <b>#{r.id}</b>
                </td>
                <td>{r.property}</td>
                <td>{r.tenant}</td>
                <td>{r.category}</td>
                <td>
                  <b>{r.cost}</b>
                </td>
                <td>
                  <StatusBadge>{r.status}</StatusBadge>
                </td>
                <td>{r.created}</td>
              </>
            ) : (
              <>
                <td>
                  <b>{type === "payments" ? `#PG-${r.id}` : r.tenant}</b>
                  {type === "payments" && <small>{r.tenant}</small>}
                </td>
                <td>{r.property}</td>
                <td>{r.reference}</td>
                <td>{r.due}</td>
                <td>
                  <b>{r.amount}</b>
                </td>
                <td>
                  <StatusBadge>
                    {type === "payments" ? (r.status === "Pago" ? "Pago" : "Pendente") : r.status}
                  </StatusBadge>
                </td>
                <td className="action-cell">
                  {type === "payments"
                    ? "Conciliar"
                    : r.status === "Pago"
                      ? "Confirmado"
                      : "Aguardando"}
                </td>
              </>
            )}
            <td>
              <MoreHorizontal />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
function MobileRecord({ type, row }: { type: string; row: any }) {
  const title = row.name ?? row.property ?? row.owner ?? row.tenant;
  return (
    <div className="record-card">
      <div>
        <b>{title}</b>
        <StatusBadge>{row.status}</StatusBadge>
      </div>
      <p>{row.address ?? row.tenant ?? row.properties}</p>
      <strong>{row.rent ?? row.amount ?? row.net ?? row.cost}</strong>
      <ArrowRight />
    </div>
  );
}

export function PropertyDetail() {
  return (
    <AppShell>
      <div className="breadcrumb">
        <Link to="/properties">
          <ArrowLeft />
          Imóveis
        </Link>
        <span>/</span>Apartamento 302
      </div>
      <PageHeader title="Apartamento 302" subtitle="Rua Pernambuco, 1234 — Savassi, Belo Horizonte">
        <Button variant="outline">Editar</Button>
        <Button variant="outline">Adicionar despesa</Button>
        <Button>
          <MaintenanceIcon />
          Criar manutenção
        </Button>
      </PageHeader>
      <div className="title-status">
        <StatusBadge>Ocupado</StatusBadge>
        <span>Código IMO-00302</span>
      </div>
      <Tabs
        labels={["Visão geral", "Contrato", "Financeiro", "Manutenção", "Documentos", "Histórico"]}
      />
      <div className="detail-grid">
        <div>
          <DetailSection
            title="Características do imóvel"
            items={[
              ["Tipo", "Apartamento"],
              ["Quartos", "3"],
              ["Banheiros", "2"],
              ["Área", "94 m²"],
              ["Aluguel mensal", "R$ 3.200"],
              ["Condomínio", "R$ 780"],
              ["IPTU", "R$ 180"],
              ["Mobiliado", "Não"],
            ]}
          />
          <section className="panel">
            <SectionTitle
              title="Locação atual"
              action={
                <Button variant="outline" size="sm" asChild>
                  <Link to="/contracts/$contractId" params={{ contractId: "48291" }}>
                    Ver contrato
                  </Link>
                </Button>
              }
            />
            <div className="tenant-block">
              <span className="avatar large">RA</span>
              <div>
                <b>Roberto Almeida</b>
                <p>roberto.almeida@email.com.br · (31) 99842-1176</p>
              </div>
              <StatusBadge>Ativo</StatusBadge>
            </div>
            <div className="info-grid">
              <Info label="Período" value="01/10/2025 → 30/09/2027" />
              <Info label="Próximo vencimento" value="10 de outubro" />
              <Info label="Garantia" value="Seguro-fiança" />
            </div>
          </section>
        </div>
        <aside>
          <section className="panel">
            <SectionTitle title="Resumo financeiro" />
            <Info label="Aluguel mensal" value="R$ 3.200" />
            <Info label="Despesas médias" value="R$ 960" />
            <Info label="Taxa de administração" value="8%" />
            <div className="net-row">
              <span>Repasse ao proprietário</span>
              <b>R$ 2.240</b>
            </div>
          </section>
          <Timeline
            title="Histórico do imóvel"
            items={[
              ["10 set 2026", "Pagamento recebido"],
              ["15 ago 2026", "Manutenção solicitada"],
              ["10 jan 2026", "Aluguel reajustado"],
              ["01 out 2025", "Contrato iniciado"],
            ]}
          />
        </aside>
      </div>
    </AppShell>
  );
}

export function ContractDetail() {
  const [renew, setRenew] = useState(false);
  return (
    <AppShell>
      <div className="breadcrumb">
        <Link to="/contracts">
          <ArrowLeft />
          Contratos
        </Link>
        <span>/</span>#48291
      </div>
      <PageHeader title="Contrato #48291" subtitle="Apartamento 302 · Roberto Almeida">
        <Button variant="outline">Editar contrato</Button>
        <Button onClick={() => setRenew(true)}>Iniciar renovação</Button>
      </PageHeader>
      <div className="title-status">
        <StatusBadge>Ativo</StatusBadge>
        <span>Vigência até 30 set 2027</span>
      </div>
      <div className="detail-grid">
        <div>
          <DetailSection
            title="Informações do contrato"
            items={[
              ["Imóvel", "Apartamento 302"],
              ["Inquilino", "Roberto Almeida"],
              ["Proprietária", "Mariana Silva"],
              ["Início", "01/10/2025"],
              ["Término", "30/09/2027"],
              ["Aluguel", "R$ 3.200"],
              ["Índice", "IGP-M"],
              ["Próximo reajuste", "01/10/2026"],
              ["Vencimento", "Dia 10"],
              ["Taxa de administração", "8%"],
              ["Garantia", "Seguro-fiança"],
            ]}
          />
          <Timeline
            title="Linha do tempo do contrato"
            items={[
              ["Hoje", "Pagamento de setembro recebido"],
              ["Em 14 dias", "Reajuste anual pelo IGP-M"],
              ["Em 45 dias", "Janela de renovação abre"],
              ["30 set 2027", "Término previsto"],
            ]}
          />
        </div>
        <aside>
          <section className="panel">
            <SectionTitle title="Próximos eventos" />
            {[
              ["Reajuste do aluguel", "Em 14 dias", "warning"],
              ["Janela de renovação", "Em 45 dias", "warning"],
              ["Próximo pagamento", "10 de outubro", "success"],
            ].map((x) => (
              <div className="event-row" key={x[0]}>
                <ToneIcon tone={x[2]} className={cn("event-icon", x[2])} />
                <div>
                  <b>{x[0]}</b>
                  <p>{x[1]}</p>
                </div>
                <ArrowRight />
              </div>
            ))}
          </section>
          <section className="panel quick-actions">
            <SectionTitle title="Ações" />
            <Button variant="outline">
              <ContractIcon />
              Gerar documento
            </Button>
            <Button variant="outline">
              <ShieldCheck />
              Enviar para assinatura
            </Button>
            <Button variant="outline" className="danger-outline">
              Encerrar contrato
            </Button>
          </section>
        </aside>
      </div>
      <RenewalDialog open={renew} onOpenChange={setRenew} />
    </AppShell>
  );
}

function RenewalDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  const [step, setStep] = useState(1);
  const finish = () => {
    if (step < 4) setStep(step + 1);
    else {
      toast.success("Renovação enviada para assinatura");
      onOpenChange(false);
      setStep(1);
    }
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="wizard-dialog">
        <DialogHeader>
          <DialogTitle>Renovar contrato #48291</DialogTitle>
          <DialogDescription>
            Revise as condições antes de gerar o novo documento.
          </DialogDescription>
        </DialogHeader>
        <Stepper step={step} labels={["Revisão", "Condições", "Documento", "Assinatura"]} />
        {step === 1 && (
          <div className="review-card">
            <h3>Partes e imóvel</h3>
            <Info label="Imóvel" value="Apartamento 302 · Savassi" />
            <Info label="Inquilino" value="Roberto Almeida" />
            <Info label="Proprietária" value="Mariana Silva" />
            <Info label="Situação" value="Sem pendências" />
          </div>
        )}
        {step === 2 && (
          <div className="form-grid">
            <Field label="Novo aluguel" value="R$ 3.384,00" />
            <Field label="Nova vigência" value="01/10/2027 → 30/09/2029" />
            <Field label="Índice de reajuste" value="IGP-M" />
            <Field label="Dia de vencimento" value="10" />
          </div>
        )}
        {step === 3 && (
          <div className="document-preview">
            <ContractIcon />
            <div>
              <b>Contrato de locação — renovação</b>
              <p>Documento atualizado com as novas condições.</p>
            </div>
            <Button variant="outline">
              <Download />
              Visualizar PDF
            </Button>
          </div>
        )}
        {step === 4 && (
          <div className="signature-review">
            <ShieldCheck />
            <h3>Pronto para assinatura</h3>
            <p>O documento será enviado para Roberto Almeida e Mariana Silva.</p>
            <div>
              <Badge variant="outline">E-mail</Badge>
              <Badge variant="outline">WhatsApp</Badge>
            </div>
          </div>
        )}
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => (step > 1 ? setStep(step - 1) : onOpenChange(false))}
          >
            {step > 1 ? "Voltar" : "Cancelar"}
          </Button>
          <Button onClick={finish}>
            {step === 1
              ? "Atualizar contrato"
              : step === 2
                ? "Gerar documento"
                : step === 3
                  ? "Enviar para assinatura"
                  : "Confirmar envio"}
            <ArrowRight />
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function ChargeDetail() {
  const [received, setReceived] = useState(false);
  const navigate = useNavigate();
  return (
    <AppShell>
      <div className="breadcrumb">
        <Link to="/charges">
          <ArrowLeft />
          Cobranças
        </Link>
        <span>/</span>#92831
      </div>
      <PageHeader title="Cobrança #92831" subtitle="Outubro de 2026 · Apartamento 302">
        <Button variant="outline">Enviar lembrete</Button>
        <Button onClick={() => setReceived(true)}>Registrar recebimento</Button>
      </PageHeader>
      <div className="detail-grid">
        <div>
          <section className="panel statement">
            <SectionTitle title="Composição da cobrança" />
            <Line label="Aluguel base" value="R$ 3.200" />
            <Line label="Condomínio" value="R$ 780" />
            <Line label="IPTU" value="R$ 180" />
            <Line label="Seguro" value="R$ 45" />
            <Line label="Desconto de pontualidade" value="−R$ 100" />
            <div className="statement-total">
              <span>Total</span>
              <b>R$ 4.105</b>
            </div>
          </section>
          <Timeline
            title="Histórico"
            items={[
              ["22 set", "Cobrança gerada"],
              ["23 set", "Boleto enviado"],
              ["Hoje", "Aguardando pagamento"],
            ]}
          />
        </div>
        <aside>
          <section className="panel">
            <SectionTitle title="Resumo" />
            <Info label="Inquilino" value="Roberto Almeida" />
            <Info label="Imóvel" value="Apartamento 302" />
            <Info label="Vencimento" value="10/10/2026" />
            <Info label="Forma" value="PIX ou boleto" />
            <Info label="Situação" value="Pendente" />
            <Button variant="outline" className="full">
              Copiar código PIX
            </Button>
            <Button variant="outline" className="full">
              <Download />
              Baixar boleto
            </Button>
          </section>
        </aside>
      </div>
      <Dialog open={received} onOpenChange={setReceived}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Registrar pagamento recebido?</DialogTitle>
            <DialogDescription>Confirme os dados para conciliar esta cobrança.</DialogDescription>
          </DialogHeader>
          <div className="form-grid">
            <Field label="Valor recebido" value="R$ 4.105,00" />
            <Field label="Data" value="22/09/2026" />
            <Field label="Forma" value="PIX" />
            <Field label="Conta de destino" value="Conta operacional · 4831" />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setReceived(false)}>
              Cancelar
            </Button>
            <Button
              onClick={() => {
                toast.success("Pagamento conciliado com sucesso");
                setReceived(false);
                navigate({ to: "/transfers" });
              }}
            >
              Conciliar e liberar repasse
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}

export function TransferDetail() {
  const [approve, setApprove] = useState(false);
  return (
    <AppShell>
      <div className="breadcrumb">
        <Link to="/transfers">
          <ArrowLeft />
          Repasses
        </Link>
        <span>/</span>Mariana Silva
      </div>
      <PageHeader title="Repasse — Mariana Silva" subtitle="Competência: setembro de 2026">
        <Button variant="outline">Enviar demonstrativo</Button>
        <Button onClick={() => setApprove(true)}>Aprovar repasse</Button>
      </PageHeader>
      <div className="detail-grid">
        <section className="panel statement">
          <SectionTitle title="Demonstrativo financeiro" subtitle="8 imóveis incluídos" />
          <h3>Receitas</h3>
          <Line label="Apartamento 302" value="R$ 3.200" />
          <Line label="Casa 18" value="R$ 4.800" />
          <Line label="Apartamento 102" value="R$ 2.900" />
          <h3>Despesas e deduções</h3>
          <Line label="Manutenção · Apartamento 302" value="−R$ 380" />
          <Line label="Condomínio" value="−R$ 780" />
          <Line label="Taxa de administração" value="−R$ 872" />
          <div className="statement-total">
            <span>Repasse líquido</span>
            <b>R$ 8.868</b>
          </div>
        </section>
        <aside>
          <section className="panel">
            <SectionTitle title="Dados bancários" />
            <Info label="Banco" value="Banco do Brasil · 001" />
            <Info label="Agência" value="3215-8" />
            <Info label="Conta" value="•••••-4" />
            <Info label="CPF" value="•••.482.196-••" />
            <div className="verified">
              <ShieldCheck />
              Dados verificados
            </div>
          </section>
        </aside>
      </div>
      <Dialog open={approve} onOpenChange={setApprove}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Aprovar repasse de R$ 8.868?</DialogTitle>
            <DialogDescription>
              O valor será marcado como aprovado para transferência a Mariana Silva.
            </DialogDescription>
          </DialogHeader>
          <div className="alert-box">
            <AlertCircle />
            Revise o demonstrativo. Após a transferência, ajustes exigirão um lançamento de
            correção.
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setApprove(false)}>
              Cancelar
            </Button>
            <Button
              onClick={() => {
                toast.success("Repasse aprovado e agendado");
                setApprove(false);
              }}
            >
              Aprovar repasse
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}

export function NewProperty() {
  const [step, setStep] = useState(1);
  const navigate = useNavigate();
  const labels = ["Informações", "Detalhes", "Proprietário", "Locação", "Documentos", "Revisão"];
  const descriptions = [
    "Comece pela identificação e endereço do imóvel.",
    "Descreva as principais características.",
    "Defina a propriedade e administração.",
    "Configure aluguel, encargos e vencimento.",
    "Anexe os documentos disponíveis.",
    "Revise os dados antes de concluir.",
  ];
  const contents: ReactNode[] = [
    <div className="form-grid">
      <Field label="Tipo de imóvel" value="Apartamento" />
      <Field label="Código" value="IMO-01249" />
      <Field label="CEP" value="30130-151" />
      <Field label="Endereço" value="Rua Pernambuco" />
      <Field label="Número" value="1234" />
      <Field label="Complemento" value="Apartamento 302" />
      <Field label="Bairro" value="Savassi" />
      <Field label="Cidade / UF" value="Belo Horizonte / MG" />
    </div>,
    <div className="form-grid">
      <Field label="Quartos" value="3" />
      <Field label="Banheiros" value="2" />
      <Field label="Vagas" value="2" />
      <Field label="Área" value="94 m²" />
      <Field label="Mobiliado" value="Não" />
      <Field label="Estado do imóvel" value="Excelente" />
    </div>,
    <div className="form-grid">
      <Field label="Proprietário" value="Mariana Silva" />
      <Field label="Participação" value="100%" />
      <Field label="Taxa de administração" value="8%" />
      <Field label="Taxas adicionais" value="Nenhuma" />
    </div>,
    <div className="form-grid">
      <Field label="Aluguel mensal" value="R$ 3.200,00" />
      <Field label="Condomínio" value="R$ 780,00" />
      <Field label="IPTU mensal" value="R$ 180,00" />
      <Field label="Seguro" value="R$ 45,00" />
      <Field label="Dia de vencimento" value="10" />
      <Field label="Multa por atraso" value="2%" />
      <Field label="Juros" value="1% ao mês" />
      <Field label="Índice de reajuste" value="IGP-M" />
    </div>,
    <div className="uploads">
      {[
        "Matrícula do imóvel",
        "Documento do proprietário",
        "Autorização de administração",
        "Outros documentos",
      ].map((item) => (
        <button key={item}>
          <FileText />
          <span>
            <b>{item}</b>
            <small>PDF, JPG ou PNG · até 10 MB</small>
          </span>
          <Plus />
        </button>
      ))}
    </div>,
    <div className="review-summary">
      <DetailSection
        title="Resumo do imóvel"
        items={[
          ["Imóvel", "Apartamento 302"],
          ["Endereço", "Rua Pernambuco, 1234 · Savassi"],
          ["Características", "3 quartos · 2 banheiros · 94 m²"],
          ["Proprietária", "Mariana Silva · 100%"],
          ["Aluguel", "R$ 3.200"],
          ["Encargos", "R$ 1.005"],
          ["Vencimento", "Dia 10"],
          ["Administração", "8%"],
        ]}
      />
    </div>,
  ];
  const next = () => {
    if (step < 6) setStep(step + 1);
    else {
      toast.success("Imóvel criado com sucesso");
      navigate({ to: "/properties/$propertyId", params: { propertyId: "apt-302" } });
    }
  };
  return (
    <AppShell>
      <div className="breadcrumb">
        <Link to="/properties">
          <ArrowLeft />
          Imóveis
        </Link>
        <span>/</span>Novo imóvel
      </div>
      <PageHeader
        title="Adicionar imóvel"
        subtitle="Cadastre as informações necessárias para iniciar a gestão."
      />
      <div className="creation-layout">
        <aside className="step-sidebar">
          {labels.map((label, index) => (
            <div
              className={cn(index + 1 === step && "current", index + 1 < step && "done")}
              key={label}
            >
              <span>{index + 1 < step ? <Check /> : index + 1}</span>
              <div>
                <b>{label}</b>
                <small>
                  {
                    [
                      "Endereço e identificação",
                      "Características físicas",
                      "Vínculo e taxas",
                      "Valores recorrentes",
                      "Arquivos do imóvel",
                      "Confira antes de criar",
                    ][index]
                  }
                </small>
              </div>
            </div>
          ))}
        </aside>
        <section className="panel wizard-page">
          <div>
            <p className="eyebrow">ETAPA {step} DE 6</p>
            <h2>{labels[step - 1]}</h2>
            <p>{descriptions[step - 1]}</p>
          </div>
          {contents[step - 1]}
          <div className="wizard-footer">
            <Button
              variant="outline"
              onClick={() => (step === 1 ? navigate({ to: "/properties" }) : setStep(step - 1))}
            >
              {step === 1 ? "Cancelar" : "Voltar"}
            </Button>
            <Button onClick={next}>
              {step === 6 ? "Criar imóvel" : "Continuar"}
              <ArrowRight />
            </Button>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
export function GenericPage({
  kind,
}: {
  kind: "landlords" | "tenants" | "documents" | "reports" | "notifications" | "settings";
}) {
  const configs: Record<typeof kind, [string, string]> = {
    landlords: ["Proprietários", "Centralize imóveis, receitas e repasses de cada proprietário."],
    tenants: ["Inquilinos", "Acompanhe contratos, pagamentos e solicitações dos inquilinos."],
    documents: ["Documentos", "Organize contratos, laudos, autorizações e comprovantes."],
    reports: ["Relatórios", "Analise o desempenho financeiro e operacional da carteira."],
    notifications: [
      "Central de notificações",
      "Prioridades financeiras, contratuais e operacionais.",
    ],
    settings: ["Configurações", "Gerencie regras, usuários e preferências da imobiliária."],
  };
  const config = configs[kind];
  return (
    <AppShell>
      <PageHeader title={config[0]} subtitle={config[1]}>
        {kind !== "settings" && (
          <Button>
            {kind === "reports" ? <Download /> : <Plus />}
            {kind === "reports" ? "Exportar relatório" : "Adicionar"}
          </Button>
        )}
      </PageHeader>
      {kind === "reports" ? (
        <Reports />
      ) : kind === "notifications" ? (
        <Notifications />
      ) : (
        <GenericDirectory kind={kind} />
      )}
    </AppShell>
  );
}
function GenericDirectory({ kind }: { kind: string }) {
  const people =
    kind === "landlords"
      ? [
          ["Mariana Silva", "8 imóveis", "R$ 28.400/mês", "96% ocupação"],
          ["Paulo Mendes", "5 imóveis", "R$ 16.850/mês", "92% ocupação"],
          ["Helena Duarte", "12 imóveis", "R$ 42.200/mês", "98% ocupação"],
        ]
      : kind === "tenants"
        ? [
            ["Roberto Almeida", "Apartamento 302", "R$ 3.200", "Pagamento em dia"],
            ["Ana Beatriz Costa", "Casa 18", "R$ 5.800", "Renovação próxima"],
            ["Lucas Ribeiro", "Apartamento 102", "R$ 2.450", "Pagamento em atraso"],
          ]
        : kind === "documents"
          ? [
              ["Contrato #48291.pdf", "Apartamento 302", "Contrato", "22 set 2026"],
              ["Laudo de vistoria.pdf", "Casa 18", "Vistoria", "18 set 2026"],
              ["Autorização Mariana.pdf", "8 imóveis", "Autorização", "10 set 2026"],
            ]
          : [
              ["Dados da imobiliária", "Razão social, CNPJ e endereço", "", ""],
              ["Cobranças e multas", "Padrões de juros e vencimento", "", ""],
            ];
  return (
    <div className="directory-grid">
      {people.map((x, i) => (
        <div className="directory-card" key={x[0]}>
          <span className="avatar large">
            {(x[0] ?? "")
              .split(" ")
              .map((y) => y.charAt(0))
              .slice(0, 2)
              .join("")}
          </span>
          <div>
            <b>{x[0]}</b>
            <p>{x[1]}</p>
            <small>
              {x[2]} {x[3] && `· ${x[3]}`}
            </small>
          </div>
          <Button variant="ghost" size="icon">
            <MoreHorizontal />
          </Button>
        </div>
      ))}
    </div>
  );
}
function Reports() {
  return (
    <>
      <div className="toolbar">
        <Button variant="outline">
          01 set — 30 set 2026
          <CalendarClock />
        </Button>
        <Button variant="outline">
          Todos os imóveis
          <ChevronDown />
        </Button>
      </div>
      <div className="report-grid">
        {[
          ["Financeiro", ["Receita", "Contas a receber", "Inadimplência", "Repasses", "Despesas"]],
          ["Carteira", ["Ocupação", "Vacância", "Aluguel médio", "Desempenho por imóvel"]],
          ["Contratos", ["Ativos", "A vencer", "Renovados", "Encerrados"]],
          ["Manutenção", ["Chamados abertos", "Tempo de resolução", "Custo por imóvel"]],
        ].map((x) => (
          <section className="panel" key={x[0] as string}>
            <span className="report-icon">
              <ReportIcon />
            </span>
            <h2>{x[0]}</h2>
            {(x[1] as string[]).map((y) => (
              <button key={y}>
                {y}
                <ArrowRight />
              </button>
            ))}
          </section>
        ))}
      </div>
    </>
  );
}
function Notifications() {
  return (
    <div className="notifications-panel">
      {[
        [
          "Crítico",
          "Pagamento em atraso",
          "A cobrança de Lucas Ribeiro está vencida há 12 dias.",
          "Agora",
        ],
        [
          "Atenção",
          "7 manutenções aguardam aprovação",
          "Há R$ 8.460 em orçamentos pendentes.",
          "12 min",
        ],
        ["Atenção", "Contrato próximo do vencimento", "Casa 18 vence em 53 dias.", "1 h"],
        ["Informativo", "Pagamento recebido", "R$ 4.105 de Roberto Almeida.", "2 h"],
        ["Informativo", "Repasse disponível", "Mariana Silva pode receber R$ 22.928.", "3 h"],
      ].map((x, i) => {
        const tone = i === 0 ? "danger" : i < 3 ? "warning" : "info";
        return (
          <div className="notification-row" key={x[1]}>
            <span className={cn("notification-icon", tone)}>
              <ToneIcon tone={tone} />
            </span>
            <div>
              <small className={`notification-tag-${tone}`}>{x[0]}</small>
              <b>{x[1]}</b>
              <p>{x[2]}</p>
            </div>
            <time>{x[3]}</time>
          </div>
        );
      })}
    </div>
  );
}
function Tabs({ labels }: { labels: string[] }) {
  const [active, setActive] = useState(0);
  return (
    <div className="tabs" role="tablist">
      {labels.map((l, i) => (
        <button
          role="tab"
          aria-selected={active === i}
          onClick={() => setActive(i)}
          className={active === i ? "active" : ""}
          key={l}
        >
          {l}
        </button>
      ))}
    </div>
  );
}
function DetailSection({ title, items }: { title: string; items: Array<[string, string]> }) {
  return (
    <section className="panel">
      <SectionTitle title={title} />
      <div className="info-grid">
        {items.map(([label, value]) => (
          <Info key={label} label={label} value={value} />
        ))}
      </div>
    </section>
  );
}
export function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="info">
      <span>{label}</span>
      <b>{value}</b>
    </div>
  );
}
export function Timeline({ title, items }: { title: string; items: Array<[string, string]> }) {
  return (
    <section className="panel timeline">
      <SectionTitle title={title} />
      {items.map(([date, event], i) => (
        <div className="timeline-row" key={date}>
          <span className={i === 0 ? "active" : ""} />
          <div>
            <small>{date}</small>
            <b>{event}</b>
          </div>
        </div>
      ))}
    </section>
  );
}
export function Line({ label, value }: { label: string; value: string }) {
  return (
    <div className="statement-line">
      <span>{label}</span>
      <b>{value}</b>
    </div>
  );
}
function Field({ label, value }: { label: string; value: string }) {
  return (
    <label className="field">
      <span>{label}</span>
      <Input defaultValue={value} />
    </label>
  );
}
function Stepper({ step, labels }: { step: number; labels: string[] }) {
  return (
    <div className="stepper">
      {labels.map((l, i) => (
        <div className={cn(i + 1 === step && "active", i + 1 < step && "done")} key={l}>
          <span>{i + 1 < step ? <Check /> : i + 1}</span>
          <b>{l}</b>
        </div>
      ))}
    </div>
  );
}
