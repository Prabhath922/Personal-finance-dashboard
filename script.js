const fileInput = document.getElementById('csv-file');
        const fileName = document.getElementById('file-name');
        const uploadBtn = document.getElementById('upload-btn');
        const dashboard = document.getElementById('dashboard');
        const categoryChartCanvas = document.getElementById('category-chart');
        const trendChartCanvas = document.getElementById('trend-chart');
        const transactionTableBody = document.getElementById('transaction-table-body');
        const insightsContainer = document.getElementById('insights-container');
        const totalIncomeElement = document.getElementById('total-income');
        const totalExpensesElement = document.getElementById('total-expenses');
        const netSavingsElement = document.getElementById('net-savings');

        // Chart instances
        let categoryChart = null;
        let trendChart = null;

        // Event listeners
        fileInput.addEventListener('change', handleFileSelect);
        uploadBtn.addEventListener('click', handleFileUpload);

        function handleFileSelect(event) {
            const file = event.target.files[0];
            if (file) {
                fileName.textContent = file.name;
                uploadBtn.disabled = false;
            } else {
                fileName.textContent = 'No file chosen';
                uploadBtn.disabled = true;
            }
        }

        function handleFileUpload() {
            const file = fileInput.files[0];
            if (!file) return;

            const reader = new FileReader();
            reader.onload = function(e) {
                const csvData = e.target.result;
                processCSVData(csvData);
            };
            reader.readAsText(file);
        }

        function processCSVData(csvData) {
            // Parse CSV data
            const transactions = parseCSV(csvData);
            
            // Categorize transactions
            const categorizedTransactions = categorizeTransactions(transactions);
            
            // Calculate summary
            calculateSummary(categorizedTransactions);
            
            // Render visualizations
            renderCharts(categorizedTransactions);
            
            // Render transaction table
            renderTransactionTable(categorizedTransactions);
            
            // Generate insights
            generateInsights(categorizedTransactions);
            
            // Show dashboard
            dashboard.style.display = 'grid';
        }

        function parseCSV(csvData) {
            // Simple CSV parsing (in a real app, use a more robust solution)
            const lines = csvData.split('\n');
            const transactions = [];
            
            // Assume first line is header
            for (let i = 1; i < lines.length; i++) {
                const line = lines[i].trim();
                if (!line) continue;
                
                const parts = line.split(',');
                if (parts.length >= 3) {
                    const date = parts[0].trim();
                    const description = parts[1].trim();
                    const amount = parseFloat(parts[2].trim());
                    
                    if (!isNaN(amount)) {
                        transactions.push({
                            date,
                            description,
                            amount
                        });
                    }
                }
            }
            
            return transactions;
        }

        function categorizeTransactions(transactions) {
            // Define categories and their keywords
            const categories = [
                {
                    name: 'Food',
                    keywords: ['restaurant', 'grocery', 'supermarket', 'cafe', 'food', 'coffee', 'bakery', 'dining'],
                    color: '#ff6b6b'
                },
                {
                    name: 'Transport',
                    keywords: ['bus', 'train', 'taxi', 'uber', 'lyft', 'gas', 'fuel', 'transport', 'metro', 'subway'],
                    color: '#339af0'
                },
                {
                    name: 'Rent',
                    keywords: ['rent', 'mortgage', 'housing'],
                    color: '#ff922b'
                },
                {
                    name: 'Entertainment',
                    keywords: ['movie', 'concert', 'netflix', 'hobby', 'game', 'gym', 'sports', 'music'],
                    color: '#845ef7'
                },
                {
                    name: 'Utilities',
                    keywords: ['electric', 'water', 'gas', 'internet', 'phone', 'electricity', 'utility'],
                    color: '#20c997'
                },
                {
                    name: 'Shopping',
                    keywords: ['store', 'shop', 'mall', 'amazon', 'walmart', 'target', 'clothing', 'shoes'],
                    color: '#f06595'
                }
            ];
            
            // Categorize each transaction
            return transactions.map(transaction => {
                const description = transaction.description.toLowerCase();
                let category = 'Other';
                let color = '#adb5bd';
                
                for (const cat of categories) {
                    for (const keyword of cat.keywords) {
                        if (description.includes(keyword)) {
                            category = cat.name;
                            color = cat.color;
                            break;
                        }
                    }
                    if (category !== 'Other') break;
                }
                
                return {
                    ...transaction,
                    category,
                    color
                };
            });
        }

        function calculateSummary(transactions) {
            let totalIncome = 0;
            let totalExpenses = 0;
            
            transactions.forEach(transaction => {
                if (transaction.amount > 0) {
                    totalIncome += transaction.amount;
                } else {
                    totalExpenses += Math.abs(transaction.amount);
                }
            });
            
            const netSavings = totalIncome - totalExpenses;
            
            totalIncomeElement.textContent = `$${totalIncome.toFixed(2)}`;
            totalExpensesElement.textContent = `$${totalExpenses.toFixed(2)}`;
            netSavingsElement.textContent = `$${netSavings.toFixed(2)}`;
        }

        function renderCharts(transactions) {
            // Destroy existing charts if they exist
            if (categoryChart) {
                categoryChart.destroy();
            }
            if (trendChart) {
                trendChart.destroy();
            }
            
            // Prepare data for category chart
            const categoryData = {};
            const expenses = transactions.filter(t => t.amount < 0);
            
            expenses.forEach(transaction => {
                if (!categoryData[transaction.category]) {
                    categoryData[transaction.category] = 0;
                }
                categoryData[transaction.category] += Math.abs(transaction.amount);
            });
            
            const categoryLabels = Object.keys(categoryData);
            const categoryValues = Object.values(categoryData);
            const categoryColors = [];
            
            // Get colors for each category
            categoryLabels.forEach(category => {
                const transaction = expenses.find(t => t.category === category);
                if (transaction) {
                    categoryColors.push(transaction.color);
                } else {
                    categoryColors.push('#adb5bd'); // Default color
                }
            });
            
            // Create category chart
            categoryChart = new Chart(categoryChartCanvas, {
                type: 'doughnut',
                data: {
                    labels: categoryLabels,
                    datasets: [{
                        data: categoryValues,
                        backgroundColor: categoryColors,
                        borderWidth: 1
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: {
                            position: 'right'
                        }
                    }
                }
            });
            
            // Prepare data for trend chart (group by month)
            const monthlyData = {};
            
            expenses.forEach(transaction => {
                const date = new Date(transaction.date);
                const monthYear = `${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, '0')}`;
                
                if (!monthlyData[monthYear]) {
                    monthlyData[monthYear] = 0;
                }
                monthlyData[monthYear] += Math.abs(transaction.amount);
            });
            
            const sortedMonths = Object.keys(monthlyData).sort();
            const monthLabels = sortedMonths.map(month => {
                const [year, monthNum] = month.split('-');
                return new Date(year, monthNum - 1).toLocaleString('default', { month: 'short', year: 'numeric' });
            });
            const monthValues = sortedMonths.map(month => monthlyData[month]);
            
            // Create trend chart
            trendChart = new Chart(trendChartCanvas, {
                type: 'line',
                data: {
                    labels: monthLabels,
                    datasets: [{
                        label: 'Monthly Expenses',
                        data: monthValues,
                        borderColor: '#4b6cb7',
                        backgroundColor: 'rgba(75, 108, 183, 0.1)',
                        fill: true,
                        tension: 0.2
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    scales: {
                        y: {
                            beginAtZero: true,
                            ticks: {
                                callback: function(value) {
                                    return '$' + value;
                                }
                            }
                        }
                    }
                }
            });
        }

        function renderTransactionTable(transactions) {
            // Clear existing table rows
            transactionTableBody.innerHTML = '';
            
            // Sort transactions by date (newest first)
            const sortedTransactions = [...transactions].sort((a, b) => {
                return new Date(b.date) - new Date(a.date);
            });
            
            // Add transactions to table
            sortedTransactions.forEach(transaction => {
                const row = document.createElement('tr');
                
                const dateCell = document.createElement('td');
                dateCell.textContent = new Date(transaction.date).toLocaleDateString();
                
                const descCell = document.createElement('td');
                descCell.textContent = transaction.description;
                
                const amountCell = document.createElement('td');
                amountCell.textContent = transaction.amount < 0 
                    ? `-$${Math.abs(transaction.amount).toFixed(2)}` 
                    : `$${transaction.amount.toFixed(2)}`;
                amountCell.style.color = transaction.amount < 0 ? '#dc3545' : '#28a745';
                amountCell.style.fontWeight = '500';
                
                const categoryCell = document.createElement('td');
                const categoryBadge = document.createElement('span');
                categoryBadge.textContent = transaction.category;
                categoryBadge.classList.add('category-badge', `category-${transaction.category.toLowerCase()}`);
                categoryCell.appendChild(categoryBadge);
                
                row.appendChild(dateCell);
                row.appendChild(descCell);
                row.appendChild(amountCell);
                row.appendChild(categoryCell);
                
                transactionTableBody.appendChild(row);
            });
        }

        function generateInsights(transactions) {
            insightsContainer.innerHTML = '';
            
            // Get expenses only
            const expenses = transactions.filter(t => t.amount < 0);
            
            // Calculate total expenses
            const totalExpenses = expenses.reduce((sum, t) => sum + Math.abs(t.amount), 0);
            
            // Calculate spending by category
            const spendingByCategory = {};
            expenses.forEach(transaction => {
                if (!spendingByCategory[transaction.category]) {
                    spendingByCategory[transaction.category] = 0;
                }
                spendingByCategory[transaction.category] += Math.abs(transaction.amount);
            });
            
            // Find largest category
            let largestCategory = '';
            let largestAmount = 0;
            
            for (const category in spendingByCategory) {
                if (spendingByCategory[category] > largestAmount) {
                    largestAmount = spendingByCategory[category];
                    largestCategory = category;
                }
            }
            
            // Calculate percentage for largest category
            const largestPercentage = ((largestAmount / totalExpenses) * 100).toFixed(1);
            
            // Create insight for largest category
            if (largestCategory) {
                const insight1 = document.createElement('div');
                insight1.classList.add('insight-card');
                insight1.innerHTML = `
                    <p>Your largest spending category is <strong>${largestCategory}</strong>, 
                    accounting for <strong>${largestPercentage}%</strong> of your total expenses.</p>
                `;
                insightsContainer.appendChild(insight1);
            }
            
            // Compare with previous month if we have data
            const monthlyData = {};
            
            expenses.forEach(transaction => {
                const date = new Date(transaction.date);
                const monthYear = `${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, '0')}`;
                
                if (!monthlyData[monthYear]) {
                    monthlyData[monthYear] = 0;
                }
                monthlyData[monthYear] += Math.abs(transaction.amount);
            });
            
            const sortedMonths = Object.keys(monthlyData).sort();
            
            if (sortedMonths.length >= 2) {
                const currentMonth = sortedMonths[sortedMonths.length - 1];
                const previousMonth = sortedMonths[sortedMonths.length - 2];
                
                const currentAmount = monthlyData[currentMonth];
                const previousAmount = monthlyData[previousMonth];
                
                const change = ((currentAmount - previousAmount) / previousAmount) * 100;
                
                const insight2 = document.createElement('div');
                insight2.classList.add('insight-card');
                
                if (change > 0) {
                    insight2.innerHTML = `
                        <p>Your spending increased by <strong>${Math.abs(change).toFixed(1)}%</strong> 
                        compared to last month. Consider reviewing your expenses.</p>
                    `;
                } else {
                    insight2.innerHTML = `
                        <p>Great job! Your spending decreased by <strong>${Math.abs(change).toFixed(1)}%</strong> 
                        compared to last month.</p>
                    `;
                }
                
                insightsContainer.appendChild(insight2);
            }
            
            // Check if food spending is high (more than 30% of total)
            const foodSpending = spendingByCategory['Food'] || 0;
            const foodPercentage = ((foodSpending / totalExpenses) * 100).toFixed(1);
            
            if (foodPercentage > 30) {
                const insight3 = document.createElement('div');
                insight3.classList.add('insight-card');
                insight3.innerHTML = `
                    <p>You're spending <strong>${foodPercentage}%</strong> of your budget on food, 
                    which is higher than the recommended 30%. Consider cooking at home more often.</p>
                `;
                insightsContainer.appendChild(insight3);
            }
            
            // Add a general tip if no specific insights were generated
            if (insightsContainer.children.length === 0) {
                const generalInsight = document.createElement('div');
                generalInsight.classList.add('insight-card');
                generalInsight.innerHTML = `
                    <p>Your spending patterns look balanced. Keep tracking your expenses to maintain financial health!</p>
                `;
                insightsContainer.appendChild(generalInsight);
            }
        }

        // Sample data for demonstration purposes
        function loadSampleData() {
            const sampleCSV = `Date,Description,Amount
                2023-05-01,Salary,4500.00
                2023-05-02,Supermarket Groceries,-125.50
                2023-05-03,Gas Station,-45.30
                2023-05-05,Netflix Subscription,-15.99
                2023-05-07,Restaurant Dinner,-68.40
                2023-05-10,Amazon Shopping,-89.99
                2023-05-12,Electricity Bill,-75.25
                2023-05-15,Monthly Rent,-1200.00
                2023-05-18,Uber Ride,-22.50
                2023-05-20,Coffee Shop,-5.75
                2023-05-22,Gym Membership,-35.00
                2023-05-25,Phone Bill,-45.50
                2023-05-28,Movie Tickets,-32.00
                2023-05-30,Clothing Store,-78.35`;

            processCSVData(sampleCSV);
        }

        // Load sample data on page load for demonstration
        window.addEventListener('load', loadSampleData);