document.addEventListener('DOMContentLoaded', () => {
    const savingsForm = document.getElementById('savings-form');
    const initialBalanceInput = document.getElementById('initial-balance');
    const monthlyContributionInput = document.getElementById('monthly-contribution');
    const annualInterestRateInput = document.getElementById('annual-interest-rate');
    const yearsInput = document.getElementById('years');
    const savingsResultsDiv = document.getElementById('savings-results');
    const savingsChartContainer = document.getElementById('savings-chart-container');
    let tooltip;

    const debtForm = document.getElementById('debt-form');
    const initialDebtInput = document.getElementById('initial-debt');
    const debtAnnualRateInput = document.getElementById('debt-annual-rate');
    const monthlyPaymentInput = document.getElementById('monthly-payment');
    const extraPaymentInput = document.getElementById('extra-payment');
    const debtResultsDiv = document.getElementById('debt-results');

    const getInsightBtn = document.getElementById('get-insight-btn');
    const aiInsightBox = document.getElementById('ai-insight-box');

    savingsForm.addEventListener('submit', (e) => {
        e.preventDefault();
        calculateGrowth();
    });

    debtForm.addEventListener('submit', (e) => {
        e.preventDefault();
        calculateDebtPayoff();
    });

    getInsightBtn.addEventListener('click', () => {
        generateAIInsight();
    });


    function calculateGrowth() {
        // Get values from form inputs
        const initialBalance = parseFloat(initialBalanceInput.value);
        const monthlyContribution = parseFloat(monthlyContributionInput.value);
        const annualInterestRate = parseFloat(annualInterestRateInput.value) / 100;
        const years = parseFloat(yearsInput.value);
        const numMonths = years * 12;
        const monthlyRate = annualInterestRate / 12;

        if (isNaN(initialBalance) || isNaN(monthlyContribution) || isNaN(annualInterestRate) || isNaN(years)) {
            savingsResultsDiv.textContent = "Please enter valid numbers.";
            return;
        }

        let data = [];
        let currentBalance = initialBalance;

        // Calculate balance for each month to create the data series
        for (let i = 0; i <= numMonths; i++) {
            if (i > 0) {
                currentBalance = currentBalance * (1 + monthlyRate) + monthlyContribution;
            }
            data.push({ month: i, balance: currentBalance });
        }

        // Display final result
        const finalBalance = data[data.length - 1].balance;
        savingsResultsDiv.innerHTML = `
            <p>Your projected final balance after ${years} years is:</p>
            <p class="text-3xl font-extrabold text-indigo-600 mt-2">$${finalBalance.toLocaleString('en-US', { maximumFractionDigits: 2 })}</p>
        `;

        // Render the chart
        renderChart(data);
    }

    function renderChart(data) {
        // Clear the existing SVG
        d3.select(savingsChartContainer).select("svg").remove();

        const margin = { top: 20, right: 30, bottom: 40, left: 60 };
        const width = savingsChartContainer.clientWidth - margin.left - margin.right;
        const height = savingsChartContainer.clientHeight - margin.top - margin.bottom;

        // Create SVG
        const svg = d3.select(savingsChartContainer)
            .append("svg")
            .attr("width", width + margin.left + margin.right)
            .attr("height", height + margin.top + margin.bottom)
            .append("g")
            .attr("transform", `translate(${margin.left},${margin.top})`);

        // Create scales
        const x = d3.scaleLinear()
            .domain([0, d3.max(data, d => d.month)])
            .range([0, width]);

        const y = d3.scaleLinear()
            .domain([0, d3.max(data, d => d.balance)])
            .range([height, 0]);

        // Create axes
        const xAxis = d3.axisBottom(x)
            .ticks(Math.min(data.length / 12, 10)) // Max 10 years, or fewer if less data
            .tickFormat(d => `Year ${Math.round(d / 12)}`);
        svg.append("g")
            .attr("transform", `translate(0,${height})`)
            .call(xAxis)
            .attr("class", "axis");

        const yAxis = d3.axisLeft(y)
            .tickFormat(d => `$${d.toLocaleString()}`);
        svg.append("g")
            .call(yAxis)
            .attr("class", "axis");

        // Create the line generator
        const line = d3.line()
            .x(d => x(d.month))
            .y(d => y(d.balance));

        // Add the line path
        svg.append("path")
            .datum(data)
            .attr("class", "line")
            .attr("d", line);

        // Add a hover effect for tooltips
        if (!tooltip) {
            tooltip = d3.select("body").append("div")
                .attr("class", "tooltip")
                .style("opacity", 0);
        }

        // Append dots and handle hover for tooltips
        svg.selectAll(".dot")
            .data(data)
            .enter().append("circle")
            .attr("class", "dot")
            .attr("cx", d => x(d.month))
            .attr("cy", d => y(d.balance))
            .attr("r", 4)
            .attr("fill", "#4f46e5")
            .style("opacity", 0) // Initially invisible
            .on("mouseover", function(event, d) {
                d3.select(this).style("opacity", 1);
                tooltip.style("opacity", 1)
                    .html(`Month: ${d.month}<br/>Balance: $${d.balance.toLocaleString('en-US', { maximumFractionDigits: 2 })}`)
                    .style("left", (event.pageX + 10) + "px")
                    .style("top", (event.pageY - 28) + "px");
            })
            .on("mouseout", function(d) {
                d3.select(this).style("opacity", 0);
                tooltip.style("opacity", 0);
            });
    }

    function calculateDebtPayoff() {
        let currentDebt = parseFloat(initialDebtInput.value);
        const annualRate = parseFloat(debtAnnualRateInput.value) / 100;
        const monthlyRate = annualRate / 12;
        const minPayment = parseFloat(monthlyPaymentInput.value);
        const extraPayment = parseFloat(extraPaymentInput.value);
        const totalPayment = minPayment + extraPayment;
        let months = 0;
        let totalInterestPaid = 0;

        if (isNaN(currentDebt) || isNaN(annualRate) || isNaN(minPayment) || isNaN(extraPayment)) {
            debtResultsDiv.textContent = "Please enter valid numbers.";
            return;
        }

        if (totalPayment <= (currentDebt * monthlyRate) && currentDebt > 0) {
            debtResultsDiv.innerHTML = `<p class="text-red-500 font-medium">Your total monthly payment is less than the monthly interest. The debt will never be paid off.</p>`;
            return;
        }
        
        while (currentDebt > 0 && months < 1000) { // Safety break
            const interestThisMonth = currentDebt * monthlyRate;
            totalInterestPaid += interestThisMonth;

            const paymentAppliedToPrincipal = totalPayment - interestThisMonth;
            currentDebt -= paymentAppliedToPrincipal;
            
            if (currentDebt < 0) {
                // Adjust for the last payment
                totalInterestPaid += currentDebt;
                currentDebt = 0;
            }

            months++;
        }

        const years = Math.floor(months / 12);
        const remainingMonths = months % 12;

        debtResultsDiv.innerHTML = `
            <p>It will take you <span class="font-bold text-indigo-600">${years} years and ${remainingMonths} months</span> to pay off the debt.</p>
            <p class="mt-2">Total Interest Paid: <span class="font-bold text-indigo-600">$${totalInterestPaid.toLocaleString('en-US', { maximumFractionDigits: 2 })}</span></p>
            <p class="mt-2">Total Payments Made: <span class="font-bold text-indigo-600">$${(totalInterestPaid + parseFloat(initialDebtInput.value)).toLocaleString('en-US', { maximumFractionDigits: 2 })}</span></p>
        `;
    }

    function generateAIInsight() {
        const insights = [
            {
                category: "Coffee",
                tip: "You spend a lot on coffee. Brewing your own at home can save you an average of $200 per month."
            },
            {
                category: "Dining Out",
                tip: "Your dining out expenses are high. Try meal prepping for a week to see how much you can save."
            },
            {
                category: "Subscriptions",
                tip: "Review your monthly subscriptions. Canceling just one unused service can free up $10-$20 per month."
            },
            {
                category: "Online Shopping",
                tip: "Consider setting a weekly or monthly budget for online shopping. This helps curb impulse purchases."
            },
            {
                category: "Utilities",
                tip: "Small changes to your home habits, like turning off lights, can reduce your utility bills by up to 10%."
            },
            {
                category: "Transportation",
                tip: "Think about public transit or carpooling for a few days a week. You could save on gas and parking costs."
            }
        ];

        const randomIndex = Math.floor(Math.random() * insights.length);
        const insight = insights[randomIndex];
        
        aiInsightBox.innerHTML = `
            <p class="font-bold text-gray-800 text-lg mb-2">Insight: ${insight.category}</p>
            <p class="text-gray-600">${insight.tip}</p>
        `;
    }

    // Initial calculations on page load
    calculateGrowth();
    calculateDebtPayoff();
});
