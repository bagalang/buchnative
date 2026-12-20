"use client";

// Петте документа се рендърват като HTML за печат (както в Rust референцията —
// без docx). Полетата са свободен текст от формата.

type Data = Record<string, string>;

const STYLE: React.CSSProperties = {
  fontFamily: "'Times New Roman', Times, serif",
  fontSize: 13,
  lineHeight: 1.5,
  background: "#fff",
  color: "#000",
  padding: 24,
};

function Head({ data, title }: { data: Data; title: string }) {
  return (
    <>
      <div style={{ textAlign: "center", marginBottom: 16 }}>
        <strong>{data.company_name}</strong>
        <div>ЕИК: {data.eik} · {data.address}, {data.city}</div>
        <div>Управител: {data.manager_name}</div>
        <h2 style={{ margin: "16px 0 4px" }}>{title}</h2>
        <div>№ {data.doc_number} / {data.doc_date} · гр. {data.place}</div>
      </div>
    </>
  );
}

function Signatures({ manager }: { manager: string }) {
  return (
    <div style={{ marginTop: 40, display: "flex", justifyContent: "space-between" }}>
      <div>Работодател: _______________<br />{manager}</div>
      <div>Служител: _______________</div>
    </div>
  );
}

export function DocumentPrint({ kind, data }: { kind: string; data: Data }) {
  return (
    <div className="print-sheet" style={STYLE}>
      {kind === "tr_dog" && (
        <>
          <Head data={data} title="ТРУДОВ ДОГОВОР" />
          <p>
            Днес, {data.doc_date}, в гр. {data.place}, между <strong>{data.company_name}</strong>,
            ЕИК {data.eik}, представлявано от {data.manager_name} (наричан по-долу {"„Работодател“"}), и{" "}
            <strong>{data.emp_name}</strong>, ЕГН {data.egn}, с адрес {data.emp_address}
            (наричан по-долу {"„Служител“"}), се сключи настоящият трудов договор на основание {data.basis}.
          </p>
          <p><strong>І. ПРЕДМЕТ НА ДОГОВОРА</strong></p>
          <p>
            1. Служителят постъпва на работа на длъжност <strong>{data.position}</strong>
            {data.department && <> в отдел {"„"}{data.department}{"“"}</>}
            {data.nkpd && <> (НКПД {data.nkpd})</>}{data.kid && <> (КИД {data.kid})</>}.
          </p>
          <p>2. Договорът е {data.term_type || "безсрочен"}{data.term_end_date && <> със срок до {data.term_end_date}</>}.</p>
          <p>3. Дата на постъпване: {data.start_date}. Място на работа: {data.city}.</p>
          <p><strong>ІІ. ВЪЗНАГРАЖДЕНИЕ И РАБОТНО ВРЕМЕ</strong></p>
          <p>
            4. Основно месечно възнаграждение: <strong>{data.salary} EUR</strong>.
            Допълнително възнаграждение за трудов стаж и професионален опит: {data.seniority_pct}% на година.
          </p>
          <p>5. Работно време: {data.work_hours} часа дневно.</p>
          <p>6. Платен годишен отпуск: {data.vacation_days} работни дни.</p>
          <p>7. Срок на предизвестие: {data.notice_days} дни.</p>
          <p><strong>ІІІ. ДРУГИ УСЛОВИЯ</strong></p>
          <p>
            8. Страните спазват разпоредбите на Кодекса на труда и вътрешните правила.
            Договорът може да бъде изменяван с допълнително споразумение.
          </p>
          <p>Настоящият договор се състави в два еднообразни екземпляра — по един за всяка страна.</p>
          <Signatures manager={data.manager_name} />
        </>
      )}
      {kind === "dop_spor" && (
        <>
          <Head data={data} title="ДОПЪЛНИТЕЛНО СПОРАЗУМЕНИЕ" />
          <p>
            Днес, {data.doc_date}, между <strong>{data.company_name}</strong> и{" "}
            <strong>{data.emp_name}</strong>, ЕГН {data.egn}, се сключи настоящото допълнително
            споразумение към трудов договор № {data.contract_no} / {data.contract_date}
            на основание {data.change_basis || "чл. 119 от КТ"}.
          </p>
          <p>Страните се споразумяват за следните промени, считано от {data.effective_date}:</p>
          <ul>
            {data.new_salary && <li>Основно месечно възнаграждение: <strong>{data.new_salary} EUR</strong>.</li>}
            {data.new_position && <li>Длъжност: {data.new_position}.</li>}
            {data.new_hours && <li>Работно време: {data.new_hours} часа дневно.</li>}
          </ul>
          <p>Всички останали условия на трудовия договор остават непроменени.</p>
          <Signatures manager={data.manager_name} />
        </>
      )}
      {kind === "zap_otpusk" && (
        <>
          <Head data={data} title="ЗАПОВЕД ЗА ОТПУСК" />
          <p>
            На основание {data.leave_basis || "чл. 155, ал. 1 от КТ"} и заявление
            № {data.application_no} / {data.application_date},
          </p>
          <p style={{ textAlign: "center", fontWeight: 700 }}>НАРЕЖДАМ:</p>
          <p>
            Разрешавам на <strong>{data.emp_name}</strong>, ЕГН {data.egn}, длъжност {data.position},
            да ползва {data.leave_days} работни дни {data.leave_type || "платен годишен"} отпуск
            за {data.leave_year} г., считано от {data.leave_start} до {data.leave_end} включително.
          </p>
          <p>Препис от заповедта да се връчи на служителя срещу подпис.</p>
          <div style={{ marginTop: 40, textAlign: "right" }}>
            Управител: _______________<br />{data.manager_name}
          </div>
        </>
      )}
      {kind === "zap_prekratjavane" && (
        <>
          <Head data={data} title="ЗАПОВЕД ЗА ПРЕКРАТЯВАНЕ НА ТРУДОВ ДОГОВОР" />
          <p>На основание {data.term_basis || "чл. 326, ал. 1, т. 1 от КТ"},</p>
          <p style={{ textAlign: "center", fontWeight: 700 }}>НАРЕЖДАМ:</p>
          <p>
            1. Прекратявам трудовия договор № {data.contract_no} / {data.contract_date} с{" "}
            <strong>{data.emp_name}</strong>, ЕГН {data.egn}, длъжност {data.position},
            считано от {data.term_date}.{data.term_reason && <> Основание: {data.term_reason}.</>}
          </p>
          <p>
            2. Да се изплатят дължимите обезщетения:
            {data.comp_220 === "1" && <> по чл. 220, ал. 1 от КТ (неизползван отпуск)</>}
            {data.comp_224 === "1" && <> по чл. 224 от КТ</>}
            {data.comp_222_note && <> — {data.comp_222_note}</>}.
          </p>
          <p>3. Да се издадат необходимите документи и се внесе записът в ЕТЗ.</p>
          <div style={{ marginTop: 40, textAlign: "right" }}>
            Управител: _______________<br />{data.manager_name}
          </div>
        </>
      )}
      {kind === "predizvestie" && (
        <>
          <Head data={data} title="ПРЕДИЗВЕСТИЕ ЗА ПРЕКРАТЯВАНЕ НА ТРУДОВ ДОГОВОР" />
          <p>
            От <strong>{data.emp_name}</strong>, ЕГН {data.egn}, длъжност {data.position},
            до <strong>{data.company_name}</strong>, ЕИК {data.eik}.
          </p>
          <p>
            На основание {data.notice_basis || "чл. 326, ал. 1 от КТ"} Ви уведомявам, че желая да бъде
            прекратен трудовият ми договор № {data.contract_no} / {data.contract_date}
            по взаимно съгласие / с предизвестие, считано от {data.notice_end_date}.
          </p>
          <p>Моля да предприемете необходимите действия по прекратяване на правоотношението.</p>
          <div style={{ marginTop: 40, display: "flex", justifyContent: "space-between" }}>
            <div>Дата: {data.signed_date || data.doc_date}</div>
            <div>С уважение: _______________<br />{data.emp_name}</div>
          </div>
        </>
      )}
    </div>
  );
}
