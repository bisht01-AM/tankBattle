import './Records.css'

export type RecordEntry = {
	name: string
	time: number | null
}

type RecordsProps = {
	records: RecordEntry[]
	onBack: () => void
	onReset: () => void
}

function Records({ records, onBack, onReset }: RecordsProps) {
	const sortedRecords = [...records].sort((first, second) => (second.time ?? -1) - (first.time ?? -1))

	return (
		<main className="records-screen">
			<h1>TANK BATTLE RECORDS</h1>
			<table className="records-table">
				<thead>
					<tr><th>Player Name</th><th>Survival time (seconds)</th></tr>
				</thead>
				<tbody>
					{sortedRecords.map((record, index) => (
						<tr key={`${record.name}-${index}`}>
							<td>{record.name || '-'}</td>
							<td>{record.time ?? '-'}</td>
						</tr>
					))}
				</tbody>
			</table>
			<button type="button" onClick={onReset}>Reset records</button><br/>
			<button type="button" onClick={onBack}>Return home</button>
		</main>
	)
}

export default Records
