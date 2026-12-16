import { Link } from "react-router-dom";
import { RequestFeedback, ResultList, SkeletonList, useApiRequest } from "demo-ui";
import { getAccounts } from "../api/accountsApi";

export function AccountsList() {
  const request = useApiRequest(getAccounts, []);
  const { data, loading, error } = request;

  return (
    <div className="bank-page mx-auto max-w-2xl">
      <div className="bank-page-heading">
        <div><h1>Cuentas</h1><p className="bank-description">Tus productos y saldos, en un solo lugar.</p></div>
      </div>

      {loading && <SkeletonList rows={3} />}

      <RequestFeedback {...request} errorMessage="No se pudieron cargar las cuentas." />

      {!loading && !error && data && (
        <ResultList
          items={data}
          renderItem={(account) => (
            <li key={account.id}>
              <Link
                to={`/accounts/${account.id}`}
                className="bank-account-row"
              >
                <div>
                  <p className="bank-account-name">{account.name}</p>
                  <p className="bank-account-number">{account.number}</p>
                </div>
                <div className="bank-account-balance">
                  <strong>{new Intl.NumberFormat("es-PE", { style: "currency", currency: account.currency }).format(account.balance)}</strong>
                  <span>Ver detalle →</span>
                </div>
              </Link>
            </li>
          )}
        />
      )}
    </div>
  );
}
