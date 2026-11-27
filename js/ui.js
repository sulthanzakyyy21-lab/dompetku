const ui = {
  isNotificationOpen: false,
  selectedTxWalletTab: 'all',
  selectedBankFilterTab: 'all',
  selectedActionWalletId: null,

  init() {
    document.addEventListener('click', (e) => {
      const bellBtnDesktop = document.getElementById('notif-bell-desktop');
      const bellBtnMobile = document.getElementById('notif-bell-mobile');
      const popover = document.getElementById('notif-dropdown');

      if (!popover || popover.classList.contains('hidden')) return;

      const isClickInsideBell = (bellBtnDesktop && bellBtnDesktop.contains(e.target)) ||
                                (bellBtnMobile && bellBtnMobile.contains(e.target));
      const isClickInsidePopover = popover.contains(e.target);

      if (!isClickInsideBell && !isClickInsidePopover) {
        this.toggleNotification(false);
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        this.toggleNotification(false);
        this.toggleModalWallet(false);
        this.toggleModalCategory(false);
        this.toggleModalBank(false);
        this.toggleModalBankTransfer(false);
        this.toggleModalWebhook(false);
        this.toggleModalWalletAction(false);
        this.toggleModalAllocateBank(false);
        this.toggleModalBankIncome(false);
      }
    });

    const currencyIds = [
      'tx-amount', 'wallet-budget', 'wallet-max-limit', 'wallet-monthly-limit',
      'bank-balance', 'transfer-amount', 'wallet-transfer-amount', 'allocate-amount', 'bank-income-amount'
    ];
    currencyIds.forEach(id => {
      const el = document.getElementById(id);
      if (el) utils.setupCurrencyInput(el);
    });

    this.renderCategories();
    requestAnimationFrame(() => {
      this.updateSlidingPill('dashboard');
    });
  },

  setQuickAmount(amount) {
    const input = document.getElementById('tx-amount');
    if (!input) return;
    const current = utils.parseNumber(input.value);
    const target = current + amount;
    input.value = utils.formatNumber(target);
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.focus();
  },

  currentTab: 'dashboard',

  // Animasi Count-Up Angka Finansial Interaktif & Super Smooth
  animateNumber(el, targetValue, duration = 950) {
    if (!el) return;
    targetValue = Number(targetValue) || 0;

    if (el._animationFrameId) {
      cancelAnimationFrame(el._animationFrameId);
    }

    const startValue = typeof el._currentValue === 'number' ? el._currentValue : 0;
    const diff = targetValue - startValue;

    if (diff === 0 && el._hasAnimated) {
      el.innerText = utils.formatRupiah(targetValue);
      return;
    }

    el._hasAnimated = true;
    const startTime = performance.now();
    const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);

    const step = (now) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = easeOutCubic(progress);

      const current = Math.round(startValue + diff * eased);
      el.innerText = (current < 0 ? '-' : '') + utils.formatRupiah(Math.abs(current));

      if (progress < 1) {
        el._animationFrameId = requestAnimationFrame(step);
      } else {
        el._currentValue = targetValue;
        el.innerText = (targetValue < 0 ? '-' : '') + utils.formatRupiah(Math.abs(targetValue));
        delete el._animationFrameId;
      }
    };

    el._animationFrameId = requestAnimationFrame(step);
  },

  switchTab(tabId) {
    this.currentTab = tabId;
    document.querySelectorAll('.tab-content').forEach(tab => {
      tab.classList.remove('active');
      tab.classList.add('hidden');
    });
    
    const targetTab = document.getElementById(`tab-${tabId}`);
    if (targetTab) {
      targetTab.classList.remove('hidden');
      // Trigger reflow untuk me-restart animasi transisi smooth/lazy
      void targetTab.offsetWidth;
      targetTab.classList.add('active');
    }

    if (tabId === 'dashboard') {
      const totalSaldoEl = document.getElementById('total-saldo');
      if (totalSaldoEl) totalSaldoEl._currentValue = 0;
      const incEl = document.getElementById('summary-income');
      if (incEl) incEl._currentValue = 0;
      const expEl = document.getElementById('summary-expense');
      if (expEl) expEl._currentValue = 0;
      const netEl = document.getElementById('summary-net');
      if (netEl) netEl._currentValue = 0;
      this.renderMain();
    }

    document.querySelectorAll('.nav-link').forEach(link => {
      link.classList.remove('active-nav');
    });
    const activeSidebar = document.getElementById(`nav-${tabId}`);
    if (activeSidebar) {
      activeSidebar.classList.add('active-nav');
    }

    // Physical Sliding Pill Smooth Gliding Transition
    this.updateSlidingPill(tabId);

    document.querySelectorAll('.bottom-nav-btn').forEach(btn => {
      btn.classList.remove('active-bnav');
    });
    const activeBottomNav = document.getElementById(`bnav-${tabId}`);
    if (activeBottomNav) {
      activeBottomNav.classList.add('active-bnav');
    }

    if (tabId === 'banks') {
      this.renderBanks();
      this.renderBankTransactions();
    }

    if (tabId === 'analytics') {
      analytics.renderCharts();
    }

    if (tabId === 'transactions') {
      this.renderTransactions();
    }

    const headerTitle = document.querySelector('header h1');
    if (headerTitle) {
      const titles = {
        dashboard: 'Dashboard Finansial',
        banks: 'Rekening Bank Fisik (Kas Nyata)',
        analytics: 'Laporan Analitik',
        transactions: 'Buku Mutasi Transaksi',
        add: 'Pencatatan Transaksi Baru'
      };
      if (titles[tabId]) headerTitle.innerText = titles[tabId];
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
  },

  updateSlidingPill(tabId) {
    const pill = document.getElementById('nav-sliding-pill');
    const nav = document.getElementById('sidebar-nav');
    const targetLink = document.getElementById(`nav-${tabId}`);
    if (!pill || !nav || !targetLink) return;

    const linkTop = targetLink.offsetTop;
    const linkHeight = targetLink.offsetHeight;

    pill.style.transform = `translate3d(0, ${linkTop}px, 0)`;
    pill.style.height = `${linkHeight}px`;
    pill.style.opacity = '1';
  },

  /**
   * Memicu animasi kemunculan halus saat pengguna berganti tab/divisi
   * 100% aman untuk PC spek rendah tanpa beban CPU berlebih
   */
  triggerSmoothReveal(containerIds = []) {
    containerIds.forEach((id) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.style.animation = 'none';
      void el.offsetHeight; // Single minimal reflow
      el.style.animation = '';
    });
  },

  setHistoryPeriod(period) {
    if (period === 'all') {
      state.filterMonth = 'all';
      state.filterYear = 'all';
    } else {
      state.filterMonth = new Date().getMonth();
      state.filterYear = new Date().getFullYear();
    }

    const monthSelect = document.getElementById('filter-month');
    const yearSelect = document.getElementById('filter-year');
    if (monthSelect) monthSelect.value = String(state.filterMonth);
    if (yearSelect) yearSelect.value = String(state.filterYear);

    app.renderAll();
  },

  setTxWalletFilter(walletId) {
    this.selectedTxWalletTab = walletId;
    this.renderTransactions();
  },

  initFilters() {
    const monthSelect = document.getElementById('filter-month');
    const yearSelect = document.getElementById('filter-year');
    if (!monthSelect || !yearSelect) return;
    
    const months = [
      'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
      'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
    ];
    let monthOpts = `<option value="all" ${state.filterMonth === 'all' ? 'selected' : ''}>Semua Bulan (All)</option>`;
    monthOpts += months.map((m, i) => `<option value="${i}" ${String(state.filterMonth) === String(i) ? 'selected' : ''}>${m}</option>`).join('');
    monthSelect.innerHTML = monthOpts;
    
    const currentYear = new Date().getFullYear();
    const years = [currentYear - 2, currentYear - 1, currentYear, currentYear + 1];
    let yearOpts = `<option value="all" ${state.filterYear === 'all' ? 'selected' : ''}>Semua Tahun (All)</option>`;
    yearOpts += years.map(y => `<option value="${y}" ${String(state.filterYear) === String(y) ? 'selected' : ''}>${y}</option>`).join('');
    yearSelect.innerHTML = yearOpts;

    // Listener resize untuk gliding pill agar posisi selalu presisi
    window.removeEventListener('resize', this._resizePillHandler);
    this._resizePillHandler = () => {
      this.updateSlidingPill(this.currentTab || 'dashboard');
    };
    window.addEventListener('resize', this._resizePillHandler);
  },

  setTxType(type) {
    state.currentTxType = type;
    const btnOut = document.getElementById('btn-type-out');
    const btnIn = document.getElementById('btn-type-in');
    const btnSubmit = document.getElementById('btn-submit-tx');
    const expenseFields = document.getElementById('expense-fields');
    const incomeBankField = document.getElementById('income-bank-field');
    const incomeSplitSection = document.getElementById('income-split-section');
    const catWrapper = document.getElementById('category-field-wrapper');

    if (type === 'out') {
      if (btnOut) btnOut.className = "py-2.5 text-xs font-semibold rounded-lg bg-white text-rose-700 shadow-sm border border-slate-200 transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-98";
      if (btnIn) btnIn.className = "py-2.5 text-xs font-medium rounded-lg text-slate-500 hover:text-slate-800 transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-98";
      
      if (expenseFields) expenseFields.classList.remove('hidden');
      if (incomeBankField) incomeBankField.classList.add('hidden');
      if (incomeSplitSection) incomeSplitSection.classList.add('hidden');
      if (catWrapper) catWrapper.classList.remove('hidden');

      if (btnSubmit) {
        btnSubmit.className = "w-full bg-gradient-to-r from-[#4899EA] to-[#67F3CE] hover:brightness-105 active:scale-[0.99] text-slate-950 font-bold py-3.5 rounded-xl transition-all shadow-md shadow-[#4899EA]/25 text-sm flex items-center justify-center gap-2 cursor-pointer";
        btnSubmit.innerHTML = `
          <svg class="w-4 h-4 text-slate-950" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"></path></svg>
          <span>Simpan Pengeluaran</span>
        `;
      }
      this.updateExpenseWalletStatus();
    } else {
      if (btnIn) btnIn.className = "py-2.5 text-xs font-semibold rounded-lg bg-white text-emerald-700 shadow-sm border border-slate-200 transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-98";
      if (btnOut) btnOut.className = "py-2.5 text-xs font-medium rounded-lg text-slate-500 hover:text-slate-800 transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-98";

      if (expenseFields) expenseFields.classList.add('hidden');
      if (incomeBankField) incomeBankField.classList.remove('hidden');
      if (incomeSplitSection) incomeSplitSection.classList.remove('hidden');
      if (catWrapper) catWrapper.classList.add('hidden');

      this.initIncomeSplit();
      const saveBankOnlyCheckbox = document.getElementById('income-save-bank-only');
      if (saveBankOnlyCheckbox) this.onToggleIncomeBankOnly(saveBankOnlyCheckbox.checked);

      if (btnSubmit) {
        btnSubmit.className = "w-full bg-gradient-to-r from-[#67F3CE] to-[#4899EA] hover:brightness-105 active:scale-[0.99] text-slate-950 font-bold py-3.5 rounded-xl transition-all shadow-md shadow-[#67F3CE]/25 text-sm flex items-center justify-center gap-2 cursor-pointer";
        btnSubmit.innerHTML = `
          <svg class="w-4 h-4 text-slate-950" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"></path></svg>
          <span>Simpan Pemasukan & Alokasikan</span>
        `;
      }
    }
  },

  onToggleIncomeBankOnly(isBankOnly) {
    const controls = document.getElementById('income-split-controls');
    const btnSubmit = document.getElementById('btn-submit-tx');
    if (controls) {
      controls.classList.toggle('hidden', !!isBankOnly);
    }
    if (btnSubmit && state.currentTxType === 'in') {
      const label = isBankOnly ? 'Simpan Pemasukan ke Bank' : 'Simpan Pemasukan & Alokasikan';
      btnSubmit.innerHTML = `
        <svg class="w-4 h-4 text-slate-950" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"></path></svg>
        <span>${label}</span>
      `;
    }
  },

  updateExpenseWalletStatus() {
    const infoBox = document.getElementById('tx-wallet-balance-info');
    const availEl = document.getElementById('tx-wallet-available-text');
    const badgeEl = document.getElementById('tx-wallet-status-badge');
    const walletId = document.getElementById('tx-wallet')?.value;
    if (!infoBox || !availEl || !badgeEl) return;

    const walletStats = this.getWalletStats();
    const walletBal = walletId && walletStats[walletId] ? walletStats[walletId].remaining : 0;
    const amount = utils.parseNumber(document.getElementById('tx-amount')?.value) || 0;

    availEl.innerText = utils.formatRupiah(walletBal);

    if (amount > 0 && amount > walletBal) {
      const shortage = amount - walletBal;
      infoBox.className = 'p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2';
      badgeEl.className = 'text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-200 text-rose-900 self-start sm:self-auto';
      badgeEl.innerText = `Saldo Kurang ${utils.formatRupiah(shortage)} (Tidak Bisa)`;
    } else if (walletBal <= 0) {
      infoBox.className = 'p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2';
      badgeEl.className = 'text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-200 text-amber-900 self-start sm:self-auto';
      badgeEl.innerText = 'Saldo Kosong';
    } else {
      infoBox.className = 'p-3 rounded-xl bg-slate-50 border border-slate-200/80 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2';
      badgeEl.className = 'text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 self-start sm:self-auto';
      badgeEl.innerText = 'Saldo Cukup';
    }
  },

  initIncomeSplit() {
    const container = document.getElementById('income-split-rows');
    if (!container) return;
    if (container.children.length === 0) {
      const totalAmount = utils.parseNumber(document.getElementById('tx-amount')?.value) || 0;
      const firstWalletId = state.wallets[0]?.id || '';
      this.addIncomeSplitRow(firstWalletId, totalAmount);
    } else {
      this.updateIncomeSplitSummary();
    }
  },

  addIncomeSplitRow(walletId = '', amount = 0) {
    const container = document.getElementById('income-split-rows');
    if (!container) return;

    const rowId = 'split_row_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4);
    const row = document.createElement('div');
    row.id = rowId;
    row.className = 'income-split-item flex items-center gap-2 p-2 rounded-xl bg-slate-50 border border-slate-200/80';

    const walletOptions = state.wallets.map(w => {
      const isSelected = w.id === walletId;
      return `<option value="${w.id}" ${isSelected ? 'selected' : ''}>${w.name}</option>`;
    }).join('');

    const formattedAmt = amount > 0 ? utils.formatNumber(amount) : '';

    row.innerHTML = `
      <div class="flex-1 min-w-0">
        <select class="split-wallet-select w-full bg-white border border-slate-200 rounded-lg px-2.5 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500 cursor-pointer">
          ${walletOptions}
        </select>
      </div>
      <div class="relative w-36 sm:w-44 flex-shrink-0">
        <span class="absolute left-2.5 top-1/2 -translate-y-1/2 text-[11px] font-bold text-sky-700 font-mono">Rp</span>
        <input type="text" inputmode="numeric" placeholder="0" value="${formattedAmt}"
          class="split-amount-input w-full bg-white border border-slate-200 rounded-lg pl-8 pr-2.5 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500 font-mono">
      </div>
      <button type="button" onclick="ui.removeIncomeSplitRow('${rowId}')" 
        class="w-8 h-8 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 flex items-center justify-center transition flex-shrink-0 cursor-pointer" title="Hapus Baris Alokasi">
        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
      </button>
    `;

    container.appendChild(row);

    const input = row.querySelector('.split-amount-input');
    if (input) {
      utils.setupCurrencyInput(input);
      input.addEventListener('input', () => this.updateIncomeSplitSummary());
    }

    this.updateIncomeSplitSummary();
  },

  removeIncomeSplitRow(rowId) {
    const row = document.getElementById(rowId);
    const container = document.getElementById('income-split-rows');
    if (row && container) {
      if (container.children.length <= 1) {
        alert('Minimal harus ada 1 dompet penerima alokasi pemasukan.');
        return;
      }
      row.remove();
      this.updateIncomeSplitSummary();
    }
  },

  onTxAmountChange() {
    if (state.currentTxType === 'in') {
      const container = document.getElementById('income-split-rows');
      if (container && container.children.length === 1) {
        const input = container.children[0].querySelector('.split-amount-input');
        const mainAmount = utils.parseNumber(document.getElementById('tx-amount')?.value) || 0;
        if (input) {
          input.value = mainAmount > 0 ? utils.formatNumber(mainAmount) : '';
        }
      }
      this.updateIncomeSplitSummary();
    } else {
      this.updateExpenseWalletStatus();
    }
  },

  updateIncomeSplitSummary() {
    const totalAmount = utils.parseNumber(document.getElementById('tx-amount')?.value) || 0;
    const inputs = document.querySelectorAll('.split-amount-input');
    let totalAllocated = 0;
    inputs.forEach(inp => {
      totalAllocated += utils.parseNumber(inp.value) || 0;
    });

    const diff = totalAmount - totalAllocated;

    const allocatedEl = document.getElementById('split-allocated-text');
    const remainingEl = document.getElementById('split-remaining-text');
    const badgeEl = document.getElementById('split-status-badge');

    if (allocatedEl) allocatedEl.innerText = utils.formatRupiah(totalAllocated);
    if (remainingEl) remainingEl.innerText = utils.formatRupiah(Math.max(0, diff));

    if (badgeEl) {
      if (totalAmount > 0 && diff === 0) {
        badgeEl.className = 'self-start sm:self-auto text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300';
        badgeEl.innerText = 'Pas 100%';
      } else if (diff > 0) {
        badgeEl.className = 'self-start sm:self-auto text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-300';
        badgeEl.innerText = `Kurang ${utils.formatRupiah(diff)}`;
      } else {
        badgeEl.className = 'self-start sm:self-auto text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-800 border border-rose-300';
        badgeEl.innerText = `Lebih ${utils.formatRupiah(Math.abs(diff))}`;
      }
    }
  },

  getIncomeAllocations() {
    const rows = document.querySelectorAll('.income-split-item');
    const allocations = [];
    rows.forEach(r => {
      const select = r.querySelector('.split-wallet-select');
      const input = r.querySelector('.split-amount-input');
      const walletId = select ? select.value : '';
      const amount = utils.parseNumber(input ? input.value : 0) || 0;
      const walletObj = state.wallets.find(w => w.id === walletId);
      if (walletId && amount > 0) {
        allocations.push({
          walletId,
          walletName: walletObj ? walletObj.name : 'Dompet',
          amount
        });
      }
    });
    return allocations;
  },

  getBankStats() {
    const stats = {};
    state.banks.forEach(b => {
      stats[b.id] = {
        initial: Number(b.balance || 0),
        income: 0,
        expense: 0,
        transfersIn: 0,
        transfersOut: 0,
        current: Number(b.balance || 0)
      };
    });

    state.transactions.forEach(tx => {
      const amt = Number(tx.amount || 0);
      if (tx.type === 'transfer') {
        if (stats[tx.fromBankId]) {
          stats[tx.fromBankId].transfersOut += amt;
          stats[tx.fromBankId].current -= amt;
        }
        if (stats[tx.toBankId]) {
          stats[tx.toBankId].transfersIn += amt;
          stats[tx.toBankId].current += amt;
        }
      } else if (tx.type === 'in' || tx.type === 'bank_in') {
        if (stats[tx.bankId]) {
          stats[tx.bankId].income += amt;
          stats[tx.bankId].current += amt;
        }
      } else if (tx.type === 'out') {
        if (stats[tx.bankId]) {
          stats[tx.bankId].expense += amt;
          stats[tx.bankId].current -= amt;
        }
      }
    });

    return stats;
  },

  getWalletStats() {
    const stats = {};
    state.wallets.forEach(w => {
      stats[w.id] = {
        budget: Number(w.budget || 0),
        income: 0,
        allocIn: 0,
        transfersIn: 0,
        transfersOut: 0,
        spent: 0,
        weeklySpent: 0,
        monthlySpent: 0,
        remaining: Number(w.budget || 0)
      };
    });

    state.transactions.forEach(tx => {
      const amt = Number(tx.amount || 0);
      if (tx.type === 'wallet_transfer') {
        if (stats[tx.fromWalletId]) {
          stats[tx.fromWalletId].transfersOut += amt;
          stats[tx.fromWalletId].remaining -= amt;
        }
        if (stats[tx.toWalletId]) {
          stats[tx.toWalletId].transfersIn += amt;
          stats[tx.toWalletId].remaining += amt;
        }
      } else if (tx.type === 'wallet_alloc') {
        if (stats[tx.walletId]) {
          stats[tx.walletId].allocIn += amt;
          stats[tx.walletId].remaining += amt;
        }
      } else if (tx.type === 'in') {
        if (stats[tx.walletId]) {
          stats[tx.walletId].income += amt;
          stats[tx.walletId].remaining += amt;
        }
      } else if (tx.type === 'out') {
        if (stats[tx.walletId]) {
          stats[tx.walletId].spent += amt;
          stats[tx.walletId].remaining -= amt;
          if (utils.isWithinCurrentWeek(tx.fullDate)) stats[tx.walletId].weeklySpent += amt;
          if (utils.isWithinCurrentMonth(tx.fullDate)) stats[tx.walletId].monthlySpent += amt;
        }
      }
    });

    return stats;
  },

  getUnallocatedBankBalance() {
    const bankStats = this.getBankStats();
    const walletStats = this.getWalletStats();
    let totalBankCash = 0;
    let totalWalletsCash = 0;

    Object.values(bankStats).forEach(b => { totalBankCash += Number(b.current || 0); });
    Object.values(walletStats).forEach(w => { totalWalletsCash += Number(w.remaining || 0); });

    const diff = totalBankCash - totalWalletsCash;
    return {
      totalBankCash,
      totalWalletsCash,
      diff,
      unallocated: Math.max(0, diff)
    };
  },

  renderBanks() {
    const bankListEl = document.getElementById('bank-list');
    const bankStats = this.getBankStats();
    const { totalBankCash, diff, unallocated } = this.getUnallocatedBankBalance();

    // Update Overview pada Tab Bank
    const tabTotal = document.getElementById('banks-tab-total');
    if (tabTotal) this.animateNumber(tabTotal, totalBankCash, 850);

    const tabCount = document.getElementById('banks-tab-count');
    if (tabCount) tabCount.innerText = `${state.banks.length} Rekening`;

    // Sinkronisasi status di tab bank
    const tabSync = document.getElementById('banks-tab-sync');
    if (tabSync) {
      const absDiff = Math.abs(diff);
      if (absDiff === 0) {
        tabSync.innerHTML = `
          <span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <span class="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
            Klop 100% dengan Dompet
          </span>
        `;
      } else {
        tabSync.innerHTML = `
          <span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200">
            <span class="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
            Selisih ${utils.formatRupiah(absDiff)}
          </span>
        `;
      }
    }

    // Banner sisa saldo bank di tab bank
    const banksUnallocatedBanner = document.getElementById('banks-unallocated-banner');
    const banksUnallocatedAmt = document.getElementById('banks-unallocated-amount');
    if (banksUnallocatedBanner) {
      if (unallocated > 0) {
        banksUnallocatedBanner.classList.remove('hidden');
        if (banksUnallocatedAmt) banksUnallocatedAmt.innerText = utils.formatRupiah(unallocated);
      } else {
        banksUnallocatedBanner.classList.add('hidden');
      }
    }

    // Update text shortcut di dashboard
    const quickBarText = document.getElementById('quick-bank-bar-text');
    if (quickBarText) {
      quickBarText.innerText = state.banks.map(b => `${b.name} (${utils.formatRupiah(bankStats[b.id]?.current || 0)})`).join(' • ') || 'Akses manajemen kas dan transfer di Bar Bank.';
    }

    if (bankListEl) {
      bankListEl.innerHTML = state.banks.map((b, idx) => {
        const stat = bankStats[b.id] || { initial: 0, income: 0, expense: 0, transfersIn: 0, transfersOut: 0, current: 0 };
        const hex = b.hex || '#0284c7';
        const totalIn = stat.income + stat.transfersIn;
        const totalOut = stat.expense + stat.transfersOut;

        return `
          <div class="bg-white border border-slate-200/90 hover:border-sky-300/80 rounded-2xl p-4 sm:p-5 shadow-xs hover:shadow-md transition-all flex flex-col justify-between group cascade-item" style="animation-delay: ${utils.getSafeStaggerDelay(idx, 0.08, 0.045)}">
            <div class="flex items-start justify-between mb-3">
              <div class="flex items-center gap-3">
                <div class="w-9 h-9 rounded-xl flex items-center justify-center font-bold text-xs shadow-xs text-white" style="background-color: ${hex};">
                  <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"/></svg>
                </div>
                <div>
                  <h3 class="font-bold text-sm text-slate-900 group-hover:text-sky-700 transition">${b.name}</h3>
                  <p class="text-[11px] text-slate-400">Rekening Kas Riil</p>
                </div>
              </div>
              <div class="flex items-center gap-1.5">
                <button type="button" onclick="ui.openBankIncomeModal('${b.id}')" class="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200/80 text-[11px] font-bold transition cursor-pointer active:scale-95 flex items-center gap-1" title="Tambah Pemasukan ke ${b.name}">
                  <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M12 4v16m8-8H4"/></svg>
                  <span>Pemasukan</span>
                </button>
                <button type="button" onclick="app.editBank('${b.id}')" class="p-1.5 rounded-lg text-slate-400 hover:text-sky-600 hover:bg-sky-50 transition cursor-pointer" title="Edit Rekening">
                  <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"/></svg>
                </button>
              </div>
            </div>

            <div class="mb-3">
              <span class="text-[10px] uppercase font-bold text-slate-400 block mb-0.5">Saldo Nyata di Bank</span>
              <p class="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 font-mono">${utils.formatRupiah(stat.current)}</p>
            </div>

            <div class="pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500 font-mono">
              <span>Masuk: <strong class="text-emerald-600 font-semibold">+${utils.formatRupiah(totalIn)}</strong></span>
              <span>Keluar: <strong class="text-rose-600 font-semibold">-${utils.formatRupiah(totalOut)}</strong></span>
            </div>
          </div>
        `;
      }).join('');
    }

    // Populate tx dropdowns
    const outSelect = document.getElementById('tx-bank-out');
    if (outSelect) {
      const cur = outSelect.value;
      outSelect.innerHTML = state.banks.map(b => {
        const curBal = bankStats[b.id]?.current || 0;
        return `<option value="${b.id}">${b.name} (Saldo: ${utils.formatRupiah(curBal)})</option>`;
      }).join('');
      if (cur && state.banks.some(b => b.id === cur)) outSelect.value = cur;
    }

    const inSelect = document.getElementById('tx-bank-in');
    if (inSelect) {
      const cur = inSelect.value;
      inSelect.innerHTML = state.banks.map(b => {
        const curBal = bankStats[b.id]?.current || 0;
        return `<option value="${b.id}">${b.name} (Saldo: ${utils.formatRupiah(curBal)})</option>`;
      }).join('');
      if (cur && state.banks.some(b => b.id === cur)) inSelect.value = cur;
    }

    const transferFrom = document.getElementById('transfer-from-bank');
    if (transferFrom) {
      const cur = transferFrom.value;
      transferFrom.innerHTML = state.banks.map(b => {
        const curBal = bankStats[b.id]?.current || 0;
        return `<option value="${b.id}">${b.name} (Saldo: ${utils.formatRupiah(curBal)})</option>`;
      }).join('');
      if (cur && state.banks.some(b => b.id === cur)) transferFrom.value = cur;
    }

    const transferTo = document.getElementById('transfer-to-bank');
    if (transferTo) {
      const cur = transferTo.value;
      transferTo.innerHTML = state.banks.map((b, idx) => {
        return `<option value="${b.id}" ${idx === 1 ? 'selected' : ''}>${b.name}</option>`;
      }).join('');
      if (cur && state.banks.some(b => b.id === cur)) transferTo.value = cur;
    }

    this.renderBankTransactions();
  },

  setBankFilter(bankId) {
    this.selectedBankFilterTab = bankId;
    this.renderBankTransactions();
  },

  renderBankTransactions() {
    const filterTabsEl = document.getElementById('bank-filter-tabs');
    const txListEl = document.getElementById('bank-tx-list');
    if (!txListEl) return;

    // Filter mutasi bulan dan tahun terpilih yang melibatkan rekening bank
    const monthTxs = state.transactions
      .map((tx, idx) => ({ ...tx, realIndex: idx }))
      .filter(tx => {
        const d = new Date(tx.fullDate);
        const matchMonth = state.filterMonth === 'all' || d.getMonth() === Number(state.filterMonth);
        const matchYear = state.filterYear === 'all' || d.getFullYear() === Number(state.filterYear);
        return matchMonth && matchYear;
      })
      .filter(tx => tx.type !== 'wallet_transfer' && tx.type !== 'wallet_alloc' && (tx.type === 'transfer' || tx.type === 'bank_in' || tx.bankId || tx.fromBankId || tx.toBankId))
      .sort((a, b) => {
        const timeB = b.fullDate ? new Date(b.fullDate).getTime() : 0;
        const timeA = a.fullDate ? new Date(a.fullDate).getTime() : 0;
        return (timeB - timeA) || (b.realIndex - a.realIndex);
      });

    // Render tab filter bank
    if (filterTabsEl) {
      const activeAll = this.selectedBankFilterTab === 'all'
        ? 'bg-sky-600 text-white shadow-xs font-semibold'
        : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200/80 font-medium';

      let tabsHTML = `
        <button type="button" onclick="ui.setBankFilter('all')" class="px-3 py-1.5 rounded-xl text-xs transition cursor-pointer flex items-center gap-1.5 ${activeAll}">
          <span>Semua Bank</span>
          <span class="text-[10px] px-1.5 py-0.2 rounded-full ${this.selectedBankFilterTab === 'all' ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600 font-mono'}">${monthTxs.length}</span>
        </button>
      `;

      state.banks.forEach(b => {
        const count = monthTxs.filter(tx => tx.bankId === b.id || tx.fromBankId === b.id || tx.toBankId === b.id).length;
        const isActive = this.selectedBankFilterTab === b.id;
        const btnClass = isActive
          ? 'bg-sky-600 text-white shadow-xs font-semibold'
          : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200/80 font-medium';

        tabsHTML += `
          <button type="button" onclick="ui.setBankFilter('${b.id}')" class="px-3 py-1.5 rounded-xl text-xs transition cursor-pointer flex items-center gap-1.5 ${btnClass}">
            <span class="w-2 h-2 rounded-full" style="background-color: ${isActive ? '#ffffff' : b.hex || '#0284c7'};"></span>
            <span>${b.name}</span>
            <span class="text-[10px] px-1.5 py-0.2 rounded-full ${isActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600 font-mono'}">${count}</span>
          </button>
        `;
      });

      filterTabsEl.innerHTML = tabsHTML;
    }

    const targetTxs = this.selectedBankFilterTab === 'all'
      ? monthTxs
      : monthTxs.filter(tx => tx.bankId === this.selectedBankFilterTab || tx.fromBankId === this.selectedBankFilterTab || tx.toBankId === this.selectedBankFilterTab);

    if (targetTxs.length === 0) {
      txListEl.innerHTML = `
        <div class="flex flex-col items-center justify-center py-10 px-4 bg-white border border-slate-200/80 rounded-2xl text-center">
          <div class="w-10 h-10 rounded-full bg-slate-100 text-slate-400 mx-auto flex items-center justify-center mb-2">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"/></svg>
          </div>
          <p class="text-xs font-semibold text-slate-600">Belum ada aktivitas mutasi kas pada rekening bank ini</p>
          <p class="text-[11px] text-slate-400 mt-0.5">Catatan kas masuk, keluar, atau transfer antar bank akan tercatat di sini.</p>
        </div>
      `;
      return;
    }

    const rowsHTML = targetTxs.map((tx, idx) => {
      const isTransfer = tx.type === 'transfer';
      const isIncome = tx.type === 'in' || tx.type === 'bank_in';
      let sign = '-';
      let colorClass = 'text-slate-900';
      let bankLabel = '';

      if (isTransfer) {
        const fromB = state.banks.find(b => b.id === tx.fromBankId);
        const toB = state.banks.find(b => b.id === tx.toBankId);
        if (this.selectedBankFilterTab === tx.fromBankId) {
          sign = '-';
          colorClass = 'text-rose-600';
          bankLabel = `Transfer Keluar ke ${toB?.name || 'Bank'}`;
        } else if (this.selectedBankFilterTab === tx.toBankId) {
          sign = '+';
          colorClass = 'text-emerald-600';
          bankLabel = `Transfer Masuk dari ${fromB?.name || 'Bank'}`;
        } else {
          sign = '↔';
          colorClass = 'text-sky-700';
          bankLabel = `${fromB?.name || 'Bank'} ➔ ${toB?.name || 'Bank'}`;
        }
      } else if (isIncome) {
        sign = '+';
        colorClass = 'text-emerald-600';
        const b = state.banks.find(bank => bank.id === tx.bankId);
        bankLabel = (b ? b.name : 'Bank') + (tx.type === 'bank_in' ? ' (Kas Bank)' : '');
      } else {
        sign = '-';
        colorClass = 'text-slate-900';
        const b = state.banks.find(bank => bank.id === tx.bankId);
        bankLabel = b ? b.name : 'Bank';
      }

      const dotClass = isTransfer ? 'bg-sky-500' : (isIncome ? 'bg-emerald-500' : 'bg-rose-500');

      return `
        <tr class="hover:bg-sky-50/30 transition-colors group cascade-item" style="animation-delay: ${utils.getSafeStaggerDelay(idx, 0.05, 0.045)}">
          <td class="py-2.5 px-3 sm:px-4 text-slate-500 font-medium whitespace-nowrap text-[11px] sm:text-xs">
            ${tx.date}
          </td>
          <td class="py-2.5 px-2 sm:px-4 text-slate-900 font-semibold text-xs min-w-0">
            <div class="flex items-center gap-1.5 min-w-0">
              <span class="w-1.5 h-1.5 rounded-full flex-shrink-0 ${dotClass}"></span>
              <span class="truncate block max-w-[130px] sm:max-w-xs" title="${tx.desc}">${tx.desc}</span>
            </div>
          </td>
          <td class="py-2.5 px-2 sm:px-3 whitespace-nowrap text-[10px] sm:text-xs">
            <span class="inline-flex items-center gap-1 font-semibold text-slate-700 bg-slate-100 border border-slate-200/70 px-2 py-0.5 rounded-md">
              <svg class="w-3 h-3 text-sky-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"/></svg>
              <span>${bankLabel}</span>
            </span>
          </td>
          <td class="py-2.5 px-3 sm:px-4 text-right whitespace-nowrap font-mono text-xs">
            <div class="inline-flex items-center gap-1.5 justify-end">
              <span class="font-bold ${colorClass}">
                ${sign} ${utils.formatRupiah(tx.amount)}
              </span>
              <button onclick="app.deleteTransaction(${tx.realIndex})" class="w-5 h-5 rounded hover:bg-rose-50 text-slate-300 hover:text-rose-600 inline-flex items-center justify-center transition opacity-60 group-hover:opacity-100 cursor-pointer" title="Hapus Transaksi">
                <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path></svg>
              </button>
            </div>
          </td>
        </tr>
      `;
    }).join('');

    txListEl.innerHTML = `
      <div class="bg-white border border-slate-200/90 rounded-2xl shadow-xs overflow-hidden">
        <div class="overflow-x-auto custom-scrollbar">
          <table class="w-full text-left border-collapse text-xs">
            <thead>
              <tr class="bg-slate-50/70 text-slate-500 font-semibold uppercase tracking-wider text-[10px] border-b border-slate-100">
                <th class="py-2.5 px-3 sm:px-4 w-20 sm:w-24 whitespace-nowrap">Tanggal</th>
                <th class="py-2.5 px-2 sm:px-4">Keterangan</th>
                <th class="py-2.5 px-2 sm:px-3 whitespace-nowrap">Rekening Bank</th>
                <th class="py-2.5 px-3 sm:px-4 text-right whitespace-nowrap">Nominal</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              ${rowsHTML}
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  renderModalBankList() {
    const modalList = document.getElementById('modal-bank-list');
    if (!modalList) return;
    const editingId = document.getElementById('bank-edit-id')?.value || '';
    const bankStats = this.getBankStats();

    modalList.innerHTML = state.banks.map(b => {
      const isEditing = b.id === editingId;
      const current = bankStats[b.id]?.current || 0;
      const hex = b.hex || '#0284c7';

      return `
        <div class="flex justify-between items-center p-3 rounded-xl transition ${isEditing ? 'bg-amber-50/90 border-2 border-amber-400 shadow-sm ring-2 ring-amber-200/50' : 'bg-slate-50 border border-slate-200/80 hover:bg-slate-100/60'}">
          <div class="flex items-center gap-3 min-w-0">
            <div class="w-3.5 h-3.5 rounded-full flex-shrink-0" style="background-color: ${hex};"></div>
            <div class="min-w-0">
              <div class="flex items-center gap-1.5">
                <p class="font-semibold text-xs text-slate-900 truncate">${b.name}</p>
                ${isEditing ? '<span class="text-[9px] font-bold bg-amber-200 text-amber-900 px-1.5 py-0.2 rounded-md uppercase tracking-wider">Sedang Diedit</span>' : ''}
              </div>
              <p class="text-[11px] text-slate-500 font-mono">Saldo Kas: ${utils.formatRupiah(current)}</p>
            </div>
          </div>
          <div class="flex items-center gap-1.5 flex-shrink-0">
            <button type="button" onclick="app.editBank('${b.id}')" class="text-xs ${isEditing ? 'bg-amber-600 hover:bg-amber-700 text-white font-bold' : 'bg-white border border-slate-200 hover:border-slate-300 text-slate-700 font-medium'} px-2.5 py-1.5 rounded-lg transition shadow-xs cursor-pointer">
              ${isEditing ? 'Diedit' : 'Edit'}
            </button>
            <button type="button" onclick="app.deleteBank('${b.id}')" class="text-xs bg-white border border-slate-200 hover:border-rose-200 hover:text-rose-600 text-slate-500 px-2.5 py-1.5 rounded-lg font-medium transition shadow-xs cursor-pointer">
              Hapus
            </button>
          </div>
        </div>
      `;
    }).join('');
  },

  toggleModalBank(forceState) {
    const modal = document.getElementById('modal-bank');
    if (!modal) return;
    if (typeof forceState === 'boolean') {
      if (forceState) {
        modal.classList.remove('hidden');
        modal.classList.add('flex');
        this.renderModalBankList();
      } else {
        modal.classList.remove('flex');
        modal.classList.add('hidden');
        this.resetBankForm();
      }
    } else {
      const willOpen = modal.classList.contains('hidden');
      if (willOpen) {
        modal.classList.remove('hidden');
        modal.classList.add('flex');
        this.renderModalBankList();
      } else {
        modal.classList.remove('flex');
        modal.classList.add('hidden');
        this.resetBankForm();
      }
    }
  },

  toggleModalBankTransfer(forceState) {
    const modal = document.getElementById('modal-bank-transfer');
    if (!modal) return;
    if (typeof forceState === 'boolean') {
      if (forceState) {
        modal.classList.remove('hidden');
        modal.classList.add('flex');
      } else {
        modal.classList.remove('flex');
        modal.classList.add('hidden');
      }
    } else {
      modal.classList.toggle('hidden');
      modal.classList.toggle('flex');
    }
  },

  toggleModalWebhook(forceState) {
    const modal = document.getElementById('modal-webhook');
    if (!modal) return;
    const isOpening = typeof forceState === 'boolean' ? forceState : modal.classList.contains('hidden');
    if (isOpening) {
      modal.classList.remove('hidden');
      modal.classList.add('flex');
      if (typeof app !== 'undefined' && app.loadWebhookInfo) {
        app.loadWebhookInfo();
      }
    } else {
      modal.classList.remove('flex');
      modal.classList.add('hidden');
    }
  },

  copyWebhookUrl() {
    const input = document.getElementById('webhook-url-display');
    if (!input || !input.value) return;
    const val = input.value;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(val).then(() => {
        this.showToast('✅ URL Webhook berhasil disalin ke clipboard!', 'success');
      }).catch(() => {
        input.select();
        document.execCommand('copy');
        this.showToast('✅ URL Webhook berhasil disalin!', 'success');
      });
    } else {
      input.select();
      document.execCommand('copy');
      this.showToast('✅ URL Webhook berhasil disalin!', 'success');
    }
  },

  copyWebhookToken() {
    const input = document.getElementById('webhook-token-display');
    if (!input || !input.value) return;
    const val = input.value;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(val).then(() => {
        this.showToast('✅ Token API berhasil disalin ke clipboard!', 'success');
      }).catch(() => {
        input.select();
        document.execCommand('copy');
        this.showToast('✅ Token API berhasil disalin!', 'success');
      });
    } else {
      input.select();
      document.execCommand('copy');
      this.showToast('✅ Token API berhasil disalin!', 'success');
    }
  },

  fillSimulationPreset(type) {
    const textarea = document.getElementById('sim-notif-text');
    if (!textarea) return;

    const presets = {
      bca_qris: 'Transaksi QRIS Rp 25.000,00 di KOPI KENANGAN berhasil. Saldo berkurang.',
      mandiri_indomaret: 'Berhasil melakukan transaksi Mandiri Debit di INDOMARET sebesar Rp 45.000. Sisa saldo rekening Anda Rp 4.955.000.',
      bca_income: 'Dana masuk sebesar Rp 1.000.000,00 dari PT TEKNOLOGI KARYA INDONESIA berita: Gaji Bulanan'
    };

    textarea.value = presets[type] || '';
    textarea.focus();
  },

  showToast(msg, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    const isSuccess = type === 'success';
    const isError = type === 'error';
    const borderBg = isSuccess 
      ? 'bg-emerald-950/95 text-white border-emerald-500 shadow-emerald-950/40' 
      : isError 
        ? 'bg-rose-950/95 text-white border-rose-500 shadow-rose-950/40' 
        : 'bg-slate-900/95 text-white border-sky-500 shadow-slate-900/40';

    toast.className = `pointer-events-auto flex items-start gap-3 p-3.5 rounded-2xl border shadow-xl backdrop-blur-md text-xs transition-all duration-300 transform translate-y-2 opacity-0 ${borderBg}`;
    
    const iconSvg = isSuccess 
      ? `<svg class="w-5 h-5 text-emerald-400 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>`
      : isError 
        ? `<svg class="w-5 h-5 text-rose-400 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>`
        : `<svg class="w-5 h-5 text-sky-400 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>`;

    toast.innerHTML = `
      ${iconSvg}
      <div class="flex-1 leading-snug">${msg}</div>
      <button type="button" class="text-white/60 hover:text-white transition cursor-pointer p-0.5" onclick="this.parentElement.remove()">
        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg>
      </button>
    `;

    container.appendChild(toast);
    requestAnimationFrame(() => {
      toast.classList.remove('translate-y-2', 'opacity-0');
    });

    setTimeout(() => {
      toast.classList.add('opacity-0', 'translate-y-2');
      setTimeout(() => toast.remove(), 350);
    }, 4500);
  },

  resetBankForm() {
    const editIdInput = document.getElementById('bank-edit-id');
    if (editIdInput) editIdInput.value = '';
    const nameInput = document.getElementById('bank-name');
    if (nameInput) nameInput.value = '';
    const balInput = document.getElementById('bank-balance');
    if (balInput) balInput.value = '';

    const titleEl = document.getElementById('modal-bank-title');
    if (titleEl) titleEl.innerText = 'Kelola Rekening Bank';

    const badgeEl = document.getElementById('modal-bank-badge');
    if (badgeEl) badgeEl.classList.add('hidden');

    const alertEl = document.getElementById('bank-edit-alert');
    if (alertEl) {
      alertEl.classList.add('hidden');
      alertEl.classList.remove('flex');
    }

    const iconWrap = document.getElementById('modal-bank-icon-wrap');
    if (iconWrap) {
      iconWrap.className = 'w-8 h-8 rounded-lg bg-sky-100 text-sky-700 flex items-center justify-center font-bold transition-colors';
    }

    const saveBtn = document.getElementById('btn-save-bank');
    if (saveBtn) {
      saveBtn.innerHTML = `
        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"/></svg>
        <span>Simpan Rekening Bank</span>
      `;
      saveBtn.className = 'flex-1 bg-gradient-to-r from-[#4899EA] to-[#67F3CE] hover:brightness-105 text-slate-950 font-bold py-2.5 rounded-xl text-xs transition shadow-sm shadow-[#4899EA]/25 active:scale-[0.99] cursor-pointer flex items-center justify-center gap-1.5';
    }

    const cancelBtn = document.getElementById('btn-cancel-bank');
    if (cancelBtn) {
      cancelBtn.innerText = 'Reset Form';
      cancelBtn.className = 'bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold px-4 rounded-xl text-xs transition active:scale-[0.99] cursor-pointer';
    }

    this.renderModalBankList();
  },

  setBankEditMode(bank) {
    const editIdInput = document.getElementById('bank-edit-id');
    if (editIdInput) editIdInput.value = bank.id;
    const nameInput = document.getElementById('bank-name');
    if (nameInput) nameInput.value = bank.name;
    const balInput = document.getElementById('bank-balance');
    if (balInput) balInput.value = utils.formatNumber(bank.balance || 0);

    const titleEl = document.getElementById('modal-bank-title');
    if (titleEl) titleEl.innerText = `Edit: ${bank.name}`;

    const badgeEl = document.getElementById('modal-bank-badge');
    if (badgeEl) badgeEl.classList.remove('hidden');

    const alertEl = document.getElementById('bank-edit-alert');
    const nameDisplay = document.getElementById('bank-edit-name-display');
    if (alertEl) {
      alertEl.classList.remove('hidden');
      alertEl.classList.add('flex');
    }
    if (nameDisplay) {
      nameDisplay.innerText = bank.name;
    }

    const iconWrap = document.getElementById('modal-bank-icon-wrap');
    if (iconWrap) {
      iconWrap.className = 'w-8 h-8 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center font-bold transition-colors';
    }

    const saveBtn = document.getElementById('btn-save-bank');
    if (saveBtn) {
      saveBtn.innerHTML = `
        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/></svg>
        <span>Simpan Perubahan</span>
      `;
      saveBtn.className = 'flex-1 bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-700 hover:to-amber-800 text-white font-semibold py-2.5 rounded-xl text-xs transition shadow-xs active:scale-[0.99] cursor-pointer flex items-center justify-center gap-1.5';
    }

    const cancelBtn = document.getElementById('btn-cancel-bank');
    if (cancelBtn) {
      cancelBtn.innerText = 'Batal Edit';
      cancelBtn.className = 'bg-amber-100 hover:bg-amber-200 text-amber-800 font-semibold px-4 rounded-xl text-xs transition active:scale-[0.99] cursor-pointer border border-amber-300/80';
    }

    this.renderModalBankList();
    const container = document.getElementById('modal-bank-container');
    if (container) container.scrollTo({ top: 0, behavior: 'smooth' });
    if (nameInput) setTimeout(() => nameInput.focus(), 60);
  },

  toggleModalWallet(forceState) {
    const modal = document.getElementById('modal-wallet');
    if (!modal) return;
    
    const isOpening = typeof forceState === 'boolean' ? forceState : modal.classList.contains('hidden');
    if (isOpening) {
      modal.classList.remove('hidden');
      modal.classList.add('flex');
      this.updateWalletModalUnallocatedHint();
    } else {
      modal.classList.remove('flex');
      modal.classList.add('hidden');
      this.resetWalletForm();
    }
  },

  updateWalletModalUnallocatedHint() {
    const btn = document.getElementById('btn-fill-wallet-unallocated');
    const txt = document.getElementById('wallet-modal-unallocated-text');
    if (!btn || !txt) return;
    const { unallocated } = this.getUnallocatedBankBalance();
    if (unallocated > 0) {
      txt.innerText = utils.formatRupiah(unallocated);
      btn.classList.remove('hidden');
    } else {
      btn.classList.add('hidden');
    }
  },

  fillWalletModalFromUnallocated() {
    const { unallocated } = this.getUnallocatedBankBalance();
    const editId = document.getElementById('wallet-edit-id')?.value;
    const input = document.getElementById('wallet-budget');
    if (!input) return;

    if (editId) {
      const wallet = state.wallets.find(w => w.id === editId);
      const currentBudget = Number(wallet?.budget || 0);
      input.value = utils.formatNumber(currentBudget + unallocated);
    } else {
      input.value = utils.formatNumber(unallocated);
    }
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.focus();
  },

  // --- Modal Aksi & Transfer Dana Dompet ---
  openWalletActionModal(walletId) {
    const wallet = state.wallets.find(w => w.id === walletId);
    if (!wallet) return;
    this.selectedActionWalletId = walletId;

    const walletStats = this.getWalletStats();
    const bal = walletStats[walletId]?.remaining || 0;
    const hex = wallet.hex || '#0284c7';

    const avatar = document.getElementById('action-wallet-avatar');
    if (avatar) {
      avatar.innerText = wallet.name.charAt(0).toUpperCase();
      avatar.style.backgroundColor = `${hex}18`;
      avatar.style.color = hex;
      avatar.style.border = `1px solid ${hex}35`;
    }

    const nameEl = document.getElementById('action-wallet-name');
    if (nameEl) nameEl.innerText = wallet.name;

    const balEl = document.getElementById('action-wallet-balance');
    if (balEl) balEl.innerText = utils.formatRupiah(bal);

    const { unallocated } = this.getUnallocatedBankBalance();
    const allocBtn = document.getElementById('btn-action-allocate-bank');
    const allocBadge = document.getElementById('action-unallocated-badge');
    if (allocBtn && allocBadge) {
      if (unallocated > 0) {
        allocBadge.innerText = utils.formatRupiah(unallocated);
        allocBtn.classList.remove('hidden');
      } else {
        allocBtn.classList.add('hidden');
      }
    }

    this.showWalletTransferPanel(false);
    this.toggleModalWalletAction(true);
  },

  toggleModalWalletAction(forceState) {
    const modal = document.getElementById('modal-wallet-action');
    if (!modal) return;
    const isOpening = typeof forceState === 'boolean' ? forceState : modal.classList.contains('hidden');
    if (isOpening) {
      modal.classList.remove('hidden');
      modal.classList.add('flex');
    } else {
      modal.classList.remove('flex');
      modal.classList.add('hidden');
    }
  },

  showWalletTransferPanel(show) {
    const panel = document.getElementById('wallet-transfer-panel');
    if (!panel) return;

    if (!show) {
      panel.classList.add('hidden');
      return;
    }

    if (state.wallets.length < 2) {
      alert('Minimal harus ada 2 dompet aktif untuk melakukan transfer dana antar dompet.');
      return;
    }

    const walletStats = this.getWalletStats();
    const fromSelect = document.getElementById('wallet-transfer-from');
    const toSelect = document.getElementById('wallet-transfer-to');

    if (fromSelect) {
      fromSelect.innerHTML = state.wallets.map(w => {
        const bal = walletStats[w.id]?.remaining || 0;
        return `<option value="${w.id}">${w.name} (Saldo: ${utils.formatRupiah(bal)})</option>`;
      }).join('');
      if (this.selectedActionWalletId && state.wallets.some(w => w.id === this.selectedActionWalletId)) {
        fromSelect.value = this.selectedActionWalletId;
      }
    }

    this.onWalletTransferSourceChange();

    const amtInput = document.getElementById('wallet-transfer-amount');
    if (amtInput) amtInput.value = '';
    const noteInput = document.getElementById('wallet-transfer-note');
    if (noteInput) noteInput.value = '';

    panel.classList.remove('hidden');
    if (toSelect && amtInput) setTimeout(() => amtInput.focus(), 50);
  },

  onWalletTransferSourceChange() {
    const fromSelect = document.getElementById('wallet-transfer-from');
    const toSelect = document.getElementById('wallet-transfer-to');
    if (!fromSelect || !toSelect) return;

    const fromId = fromSelect.value;
    const walletStats = this.getWalletStats();
    const otherWallets = state.wallets.filter(w => w.id !== fromId);
    const currentTo = toSelect.value;

    toSelect.innerHTML = otherWallets.map(w => {
      const bal = walletStats[w.id]?.remaining || 0;
      return `<option value="${w.id}">${w.name} (Saldo: ${utils.formatRupiah(bal)})</option>`;
    }).join('');

    if (currentTo && otherWallets.some(w => w.id === currentTo)) {
      toSelect.value = currentTo;
    }
  },

  setQuickWalletTransferAmount(mode) {
    const fromId = document.getElementById('wallet-transfer-from')?.value;
    const input = document.getElementById('wallet-transfer-amount');
    if (!input) return;
    const walletStats = this.getWalletStats();
    const avail = Math.max(0, walletStats[fromId]?.remaining || 0);

    const target = mode === 'all' ? avail : Number(mode || 0);
    input.value = target > 0 ? utils.formatNumber(target) : '';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.focus();
  },

  allocateToSelectedWallet() {
    const targetId = this.selectedActionWalletId;
    this.toggleModalWalletAction(false);
    this.openAllocateBankModal(targetId);
  },

  expenseFromSelectedWallet() {
    const targetId = this.selectedActionWalletId;
    this.toggleModalWalletAction(false);
    this.switchTab('add');
    this.setTxType('out');
    const select = document.getElementById('tx-wallet');
    if (select && targetId) {
      select.value = targetId;
      this.updateExpenseWalletStatus();
    }
  },

  editSelectedWallet() {
    const targetId = this.selectedActionWalletId;
    this.toggleModalWalletAction(false);
    if (targetId) app.editWallet(targetId);
  },

  // --- Modal Alokasi Sisa Saldo Bank ke Dompet ---
  openAllocateBankModal(preselectWalletId = '') {
    const { unallocated } = this.getUnallocatedBankBalance();
    if (unallocated <= 0) {
      this.showToast('Semua saldo kas bank sudah teralokasi ke dompet (Klop 100%).', 'info');
      this.toggleModalAllocateBank(false);
      return;
    }

    const availEl = document.getElementById('allocate-available-text');
    if (availEl) availEl.innerText = utils.formatRupiah(unallocated);

    const walletStats = this.getWalletStats();
    const select = document.getElementById('allocate-wallet-select');
    const pills = document.getElementById('allocate-wallet-pills');

    if (select) {
      const currentVal = preselectWalletId || select.value;
      select.innerHTML = state.wallets.map(w => {
        const bal = walletStats[w.id]?.remaining || 0;
        return `<option value="${w.id}">${w.name} (Saldo: ${utils.formatRupiah(bal)})</option>`;
      }).join('');
      if (currentVal && state.wallets.some(w => w.id === currentVal)) {
        select.value = currentVal;
      }
    }

    if (pills) {
      pills.innerHTML = state.wallets.map(w => `
        <button type="button" onclick="ui.selectAllocateWallet('${w.id}')"
          class="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-emerald-100 hover:text-emerald-900 border border-slate-200/80 text-[11px] font-semibold text-slate-700 transition cursor-pointer">
          + ${w.name}
        </button>
      `).join('');
    }

    const amtInput = document.getElementById('allocate-amount');
    if (amtInput) {
      amtInput.value = utils.formatNumber(unallocated);
    }

    const noteInput = document.getElementById('allocate-note');
    if (noteInput) noteInput.value = '';

    this.toggleModalAllocateBank(true);
  },

  toggleModalAllocateBank(forceState) {
    const modal = document.getElementById('modal-allocate-bank');
    if (!modal) return;
    const isOpening = typeof forceState === 'boolean' ? forceState : modal.classList.contains('hidden');
    if (isOpening) {
      modal.classList.remove('hidden');
      modal.classList.add('flex');
    } else {
      modal.classList.remove('flex');
      modal.classList.add('hidden');
    }
  },

  selectAllocateWallet(walletId) {
    const select = document.getElementById('allocate-wallet-select');
    if (select) select.value = walletId;
  },

  setQuickAllocateAmount(ratio) {
    const { unallocated } = this.getUnallocatedBankBalance();
    const input = document.getElementById('allocate-amount');
    if (!input) return;
    const val = Math.max(0, Math.round(unallocated * ratio));
    input.value = val > 0 ? utils.formatNumber(val) : '';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.focus();
  },

  // --- Modal Pemasukan Per Bank ---
  openBankIncomeModal(bankId = '') {
    const bankStats = this.getBankStats();
    const bankSelect = document.getElementById('bank-income-bank-select');
    if (bankSelect) {
      bankSelect.innerHTML = state.banks.map(b => {
        const bal = bankStats[b.id]?.current || 0;
        return `<option value="${b.id}">${b.name} (Saldo: ${utils.formatRupiah(bal)})</option>`;
      }).join('');
      if (bankId && state.banks.some(b => b.id === bankId)) {
        bankSelect.value = bankId;
      }
    }

    const walletStats = this.getWalletStats();
    const walletSelect = document.getElementById('bank-income-wallet');
    if (walletSelect) {
      walletSelect.innerHTML = state.wallets.map(w => {
        const bal = walletStats[w.id]?.remaining || 0;
        return `<option value="${w.id}">${w.name} (Saldo: ${utils.formatRupiah(bal)})</option>`;
      }).join('');
    }

    const amtInput = document.getElementById('bank-income-amount');
    if (amtInput) amtInput.value = '';
    const descInput = document.getElementById('bank-income-desc');
    if (descInput) descInput.value = '';

    const bankOnlyRadio = document.querySelector('input[name="bank-income-mode"][value="bank_only"]');
    if (bankOnlyRadio) bankOnlyRadio.checked = true;
    this.onBankIncomeModeChange();

    this.toggleModalBankIncome(true);
    if (amtInput) setTimeout(() => amtInput.focus(), 60);
  },

  toggleModalBankIncome(forceState) {
    const modal = document.getElementById('modal-bank-income');
    if (!modal) return;
    const isOpening = typeof forceState === 'boolean' ? forceState : modal.classList.contains('hidden');
    if (isOpening) {
      modal.classList.remove('hidden');
      modal.classList.add('flex');
    } else {
      modal.classList.remove('flex');
      modal.classList.add('hidden');
    }
  },

  setQuickBankIncomeAmount(addAmount) {
    const input = document.getElementById('bank-income-amount');
    if (!input) return;
    const current = utils.parseNumber(input.value) || 0;
    input.value = utils.formatNumber(current + addAmount);
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.focus();
  },

  onBankIncomeModeChange() {
    const selected = document.querySelector('input[name="bank-income-mode"]:checked')?.value || 'bank_only';
    const wrap = document.getElementById('bank-income-wallet-wrap');
    if (wrap) {
      wrap.classList.toggle('hidden', selected !== 'direct_wallet');
    }
  },

  toggleModalCategory(forceState) {
    const modal = document.getElementById('modal-category');
    if (!modal) return;
    
    if (typeof forceState === 'boolean') {
      if (forceState) {
        modal.classList.remove('hidden');
        modal.classList.add('flex');
      } else {
        modal.classList.remove('flex');
        modal.classList.add('hidden');
      }
    } else {
      modal.classList.toggle('hidden');
      modal.classList.toggle('flex');
    }
  },

  renderCategories() {
    const selectEl = document.getElementById('tx-category-select');
    if (selectEl) {
      const currentVal = selectEl.value;
      let optionsHTML = '<option value="" disabled selected>-- Pilih Kategori / Deskripsi --</option>';
      state.categories.forEach(cat => {
        optionsHTML += `<option value="${cat}">${cat}</option>`;
      });
      optionsHTML += '<option value="__manage__">+ Kelola / Tambah Kategori...</option>';
      selectEl.innerHTML = optionsHTML;
      if (currentVal && state.categories.includes(currentVal)) {
        selectEl.value = currentVal;
      }
    }

    const listEl = document.getElementById('category-manager-list');
    if (listEl) {
      if (state.categories.length === 0) {
        listEl.innerHTML = '<p class="text-xs text-slate-400 py-3 text-center">Belum ada kategori yang ditambahkan.</p>';
      } else {
        listEl.innerHTML = state.categories.map(c => `
          <div class="flex items-center justify-between p-2.5 bg-slate-50 border border-slate-200/70 rounded-xl">
            <span class="text-xs font-semibold text-slate-800">${c}</span>
            <button type="button" onclick="app.deleteCategory('${c}')" class="w-7 h-7 rounded-lg hover:bg-rose-50 text-slate-400 hover:text-rose-600 inline-flex items-center justify-center transition" title="Hapus Kategori">
              <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
            </button>
          </div>
        `).join('');
      }
    }
  },

  onCategorySelectChange(val) {
    if (val === '__manage__') {
      this.toggleModalCategory(true);
      const selectEl = document.getElementById('tx-category-select');
      if (selectEl) selectEl.value = '';
      return;
    }
    const descInput = document.getElementById('tx-desc');
    if (descInput) {
      descInput.value = val;
    }
  },

  resetWalletForm() {
    const editIdInput = document.getElementById('wallet-edit-id');
    if (editIdInput) editIdInput.value = '';
    const nameInput = document.getElementById('wallet-name');
    if (nameInput) nameInput.value = '';
    const budgetInput = document.getElementById('wallet-budget');
    if (budgetInput) budgetInput.value = '';
    const maxLimitInput = document.getElementById('wallet-max-limit');
    if (maxLimitInput) maxLimitInput.value = '';
    const monthlyLimitInput = document.getElementById('wallet-monthly-limit');
    if (monthlyLimitInput) monthlyLimitInput.value = '';

    const titleEl = document.getElementById('modal-wallet-title');
    if (titleEl) titleEl.innerText = 'Kelola Rekening & Akun';

    const badgeEl = document.getElementById('modal-wallet-badge');
    if (badgeEl) badgeEl.classList.add('hidden');

    const alertEl = document.getElementById('wallet-edit-alert');
    if (alertEl) {
      alertEl.classList.add('hidden');
      alertEl.classList.remove('flex');
    }

    const iconWrap = document.getElementById('modal-wallet-icon-wrap');
    if (iconWrap) {
      iconWrap.className = 'w-8 h-8 rounded-lg bg-sky-100 text-sky-700 flex items-center justify-center font-bold transition-colors';
    }

    const saveBtn = document.getElementById('btn-save-wallet');
    if (saveBtn) {
      saveBtn.innerHTML = `
        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"/></svg>
        <span>Simpan Rekening</span>
      `;
      saveBtn.className = 'flex-1 bg-gradient-to-r from-[#4899EA] to-[#67F3CE] hover:brightness-105 text-slate-950 font-bold py-2.5 rounded-xl text-xs transition shadow-sm shadow-[#4899EA]/25 active:scale-[0.99] cursor-pointer flex items-center justify-center gap-1.5';
    }

    const cancelBtn = document.getElementById('btn-cancel-wallet');
    if (cancelBtn) {
      cancelBtn.innerText = 'Reset Form';
      cancelBtn.className = 'bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold px-4 rounded-xl text-xs transition active:scale-[0.99] cursor-pointer';
    }

    this.renderModalWalletList();
  },

  setWalletEditMode(wallet) {
    const titleEl = document.getElementById('modal-wallet-title');
    if (titleEl) titleEl.innerText = `Edit: ${wallet.name}`;

    const badgeEl = document.getElementById('modal-wallet-badge');
    if (badgeEl) badgeEl.classList.remove('hidden');

    const alertEl = document.getElementById('wallet-edit-alert');
    const nameDisplay = document.getElementById('wallet-edit-name-display');
    if (alertEl) {
      alertEl.classList.remove('hidden');
      alertEl.classList.add('flex');
    }
    if (nameDisplay) {
      nameDisplay.innerText = wallet.name;
    }

    const iconWrap = document.getElementById('modal-wallet-icon-wrap');
    if (iconWrap) {
      iconWrap.className = 'w-8 h-8 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center font-bold transition-colors';
    }

    const saveBtn = document.getElementById('btn-save-wallet');
    if (saveBtn) {
      saveBtn.innerHTML = `
        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/></svg>
        <span>Simpan Perubahan</span>
      `;
      saveBtn.className = 'flex-1 bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-700 hover:to-amber-800 text-white font-semibold py-2.5 rounded-xl text-xs transition shadow-xs active:scale-[0.99] cursor-pointer flex items-center justify-center gap-1.5';
    }

    const cancelBtn = document.getElementById('btn-cancel-wallet');
    if (cancelBtn) {
      cancelBtn.innerText = 'Batal Edit';
      cancelBtn.className = 'bg-amber-100 hover:bg-amber-200 text-amber-800 font-semibold px-4 rounded-xl text-xs transition active:scale-[0.99] cursor-pointer border border-amber-300/80';
    }

    this.renderModalWalletList();

    const container = document.getElementById('modal-wallet-container');
    if (container) {
      container.scrollTo({ top: 0, behavior: 'smooth' });
    }

    const nameInput = document.getElementById('wallet-name');
    if (nameInput) {
      setTimeout(() => nameInput.focus(), 60);
    }
  },

  toggleNotification(forceState) {
    const popover = document.getElementById('notif-dropdown');
    if (!popover) return;

    const willOpen = typeof forceState === 'boolean' ? forceState : popover.classList.contains('hidden');

    if (willOpen) {
      popover.classList.remove('hidden');
      popover.classList.add('animate-scale-in');
      this.isNotificationOpen = true;
    } else {
      popover.classList.add('hidden');
      popover.classList.remove('animate-scale-in');
      this.isNotificationOpen = false;
    }
  },

  renderNotifications() {
    const listEl = document.getElementById('notif-list');
    const badgeDesktop = document.getElementById('notif-badge-desktop');
    const badgeMobile = document.getElementById('notif-badge-mobile');
    const countLabel = document.getElementById('notif-count-label');
    const summaryBadge = document.getElementById('notif-summary-badge');

    const notifs = state.notifications || [];
    const count = notifs.length;

    if (count > 0) {
      if (badgeDesktop) badgeDesktop.classList.remove('hidden');
      if (badgeMobile) badgeMobile.classList.remove('hidden');
      if (summaryBadge) {
        summaryBadge.innerText = `${count} Perhatian`;
        summaryBadge.className = 'text-[11px] font-semibold px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200';
      }
      if (countLabel) countLabel.innerText = `${count} peringatan limit aktif`;
    } else {
      if (badgeDesktop) badgeDesktop.classList.add('hidden');
      if (badgeMobile) badgeMobile.classList.add('hidden');
      if (summaryBadge) {
        summaryBadge.innerText = 'Normal';
        summaryBadge.className = 'text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200';
      }
      if (countLabel) countLabel.innerText = 'Semua pengeluaran dalam batas aman';
    }

    if (!listEl) return;

    if (count === 0) {
      listEl.innerHTML = `
        <div class="py-8 px-4 text-center">
          <div class="w-10 h-10 rounded-full bg-slate-100 text-slate-400 mx-auto flex items-center justify-center mb-2.5">
            <svg class="w-5 h-5 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path>
            </svg>
          </div>
          <p class="text-xs font-semibold text-slate-700">Tidak ada limit yang terlampaui</p>
          <p class="text-[11px] text-slate-400 mt-1">Seluruh akun dompet beroperasi dalam batas anggaran yang ditentukan.</p>
        </div>
      `;
      return;
    }

    listEl.innerHTML = notifs.map(item => {
      const isCritical = item.percent >= 100;
      return `
        <div class="p-3.5 hover:bg-slate-50 transition border-b border-slate-100 last:border-b-0 flex items-start gap-3">
          <div class="w-7 h-7 rounded-lg flex-shrink-0 flex items-center justify-center ${isCritical ? 'bg-rose-50 text-rose-600 border border-rose-100' : 'bg-amber-50 text-amber-600 border border-amber-100'}">
            <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path>
            </svg>
          </div>
          <div class="flex-1 min-w-0">
            <div class="flex items-center justify-between gap-2 mb-1">
              <p class="text-xs font-bold ${isCritical ? 'text-rose-700' : 'text-amber-800'} truncate">
                ${item.title}
              </p>
              <span class="text-[10px] font-semibold font-mono px-1.5 py-0.5 rounded ${isCritical ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-800'}">
                ${item.percent}%
              </span>
            </div>
            <p class="text-[11px] text-slate-600 leading-snug">
              Akun <span class="font-semibold text-slate-800">${item.walletName}</span> telah mencapai pengeluaran 
              <span class="font-medium text-slate-800">${utils.formatRupiah(item.spent)}</span> dari limit 
              <span class="font-medium text-slate-800">${utils.formatRupiah(item.limit)}</span>.
            </p>
            <div class="w-full bg-slate-100 rounded-full h-1.5 mt-2 overflow-hidden">
              <div class="h-1.5 rounded-full ${isCritical ? 'bg-rose-500' : 'bg-amber-500'}" style="width: ${Math.min(item.percent, 100)}%"></div>
            </div>
          </div>
        </div>
      `;
    }).join('');
  },

  renderModalWalletList() {
    const modalList = document.getElementById('modal-wallet-list');
    if (!modalList) return;
    const editingId = document.getElementById('wallet-edit-id')?.value || '';

    modalList.innerHTML = state.wallets.map(w => {
      const isEditing = w.id === editingId;
      const hasWeekly = w.maxLimit && w.maxLimit > 0;
      const hasMonthly = w.monthlyLimit && w.monthlyLimit > 0;
      const limitText = [];
      if (hasWeekly) limitText.push(`Mgg: ${utils.formatRupiah(w.maxLimit)}`);
      if (hasMonthly) limitText.push(`Bln: ${utils.formatRupiah(w.monthlyLimit)}`);
      if (limitText.length === 0) limitText.push('Tanpa Limit');

      return `
        <div class="flex justify-between items-center p-3.5 rounded-xl transition ${isEditing ? 'bg-amber-50/90 border-2 border-amber-400 shadow-sm ring-2 ring-amber-200/50' : 'bg-slate-50 border border-slate-200/80 hover:bg-slate-100/60'}">
          <div class="flex items-center gap-3">
            <div class="w-3.5 h-3.5 rounded-full flex-shrink-0" style="background-color: ${w.hex};"></div>
            <div>
              <div class="flex items-center gap-1.5">
                <p class="font-semibold text-xs text-slate-900">${w.name}</p>
                ${isEditing ? '<span class="text-[9px] font-bold bg-amber-200 text-amber-900 px-1.5 py-0.2 rounded-md uppercase tracking-wider">Sedang Diedit</span>' : ''}
              </div>
              <p class="text-[11px] text-slate-500 mt-0.5 font-medium">${limitText.join(' • ')}</p>
            </div>
          </div>
          <div class="flex gap-2">
            <button type="button" onclick="app.editWallet('${w.id}')" class="text-xs ${isEditing ? 'bg-amber-600 hover:bg-amber-700 text-white font-bold' : 'bg-white border border-slate-200 hover:border-slate-300 text-slate-700 font-medium'} px-2.5 py-1.5 rounded-lg transition shadow-xs cursor-pointer">
              ${isEditing ? 'Sedang Diedit' : 'Edit'}
            </button>
            <button type="button" onclick="app.deleteWallet('${w.id}')" class="text-xs bg-white border border-slate-200 hover:border-rose-200 hover:text-rose-600 text-slate-500 px-2.5 py-1.5 rounded-lg font-medium transition shadow-xs cursor-pointer">Hapus</button>
          </div>
        </div>
      `;
    }).join('');
  },

  renderMain() {
    // 1. Hitung Total Kas Nyata Bank, Mutasi Dompet & Sisa Saldo Bank Belum Teralokasi
    const walletStats = this.getWalletStats();
    const { totalBankCash, diff, unallocated } = this.getUnallocatedBankBalance();

    // Total Saldo Likuid adalah total dari saldo bank (Count-Up Interaktif dari 0)
    const totalSaldoEl = document.getElementById('total-saldo');
    if (totalSaldoEl) this.animateNumber(totalSaldoEl, totalBankCash, 1100);

    // 2. Hitung Ringkasan Finansial Periode Terpilih
    let sumIncome = 0;
    let sumExpense = 0;

    state.transactions.forEach(tx => {
      if (tx.type === 'transfer' || tx.type === 'wallet_transfer' || tx.type === 'wallet_alloc') return;
      const amount = Number(tx.amount);
      const txDate = new Date(tx.fullDate);
      const isSelectedMonth = (state.filterMonth === 'all' || txDate.getMonth() === Number(state.filterMonth)) &&
                              (state.filterYear === 'all' || txDate.getFullYear() === Number(state.filterYear));

      if (tx.type === 'in' || tx.type === 'bank_in') {
        if (isSelectedMonth) sumIncome += amount;
      } else if (tx.type === 'out') {
        if (isSelectedMonth) sumExpense += amount;
      }
    });
    
    const incEl = document.getElementById('summary-income');
    const expEl = document.getElementById('summary-expense');
    const netEl = document.getElementById('summary-net');
    if (incEl) this.animateNumber(incEl, sumIncome, 950);
    if (expEl) this.animateNumber(expEl, sumExpense, 950);
    if (netEl) this.animateNumber(netEl, sumIncome - sumExpense, 1000);

    // 3. Validasi Sinkronisasi Kas Bank vs Dompet & Banner Otomatis Sisa Saldo Bank
    const absDiff = Math.abs(diff);
    const syncBadge = document.getElementById('balance-sync-badge');
    const syncDot = document.getElementById('balance-sync-dot');
    const syncText = document.getElementById('balance-sync-text');

    if (syncBadge && syncDot && syncText) {
      if (absDiff === 0) {
        syncBadge.className = 'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-semibold bg-emerald-500/20 backdrop-blur-md border border-emerald-400/30 text-emerald-200';
        syncDot.className = 'w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse';
        syncText.innerText = 'Klop 100% (Kas Bank = Dompet)';
      } else {
        syncBadge.className = 'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-semibold bg-amber-500/20 backdrop-blur-md border border-amber-400/30 text-amber-200';
        syncDot.className = 'w-1.5 h-1.5 rounded-full bg-amber-400';
        syncText.innerText = `Selisih: ${utils.formatRupiah(absDiff)} (Perlu Penyesuaian)`;
      }
    }

    const unallocatedBanner = document.getElementById('unallocated-bank-banner');
    const unallocatedAmountEl = document.getElementById('dashboard-unallocated-amount');
    if (unallocatedBanner) {
      if (unallocated > 0) {
        unallocatedBanner.classList.remove('hidden');
        if (unallocatedAmountEl) unallocatedAmountEl.innerText = utils.formatRupiah(unallocated);
      } else {
        unallocatedBanner.classList.add('hidden');
      }
    }

    state.notifications = [];

    const walletListEl = document.getElementById('wallet-list');
    if (walletListEl) walletListEl.innerHTML = '';

    state.wallets.forEach((w, idx) => {
      const stats = walletStats[w.id] || { spent: 0, weeklySpent: 0, monthlySpent: 0, income: 0, remaining: Number(w.budget || 0) };
      const remaining = stats.remaining;
      const maxLimit = Number(w.maxLimit) || 0;
      const monthlyLimit = Number(w.monthlyLimit) || 0;
      
      const hasWeeklyLimit = maxLimit > 0;
      const hasMonthlyLimit = monthlyLimit > 0;

      const percentWeekly = hasWeeklyLimit ? Math.round((stats.weeklySpent / maxLimit) * 100) : 0;
      const percentMonthly = hasMonthlyLimit ? Math.round((stats.monthlySpent / monthlyLimit) * 100) : 0;

      if (hasWeeklyLimit && percentWeekly >= 80) {
        state.notifications.push({
          type: 'weekly',
          walletId: w.id,
          walletName: w.name,
          percent: percentWeekly,
          spent: stats.weeklySpent,
          limit: maxLimit,
          title: percentWeekly >= 100 ? 'Limit Mingguan Terlampaui' : 'Peringatan Limit Mingguan'
        });
      }

      if (hasMonthlyLimit && percentMonthly >= 80) {
        state.notifications.push({
          type: 'monthly',
          walletId: w.id,
          walletName: w.name,
          percent: percentMonthly,
          spent: stats.monthlySpent,
          limit: monthlyLimit,
          title: percentMonthly >= 100 ? 'Limit Bulanan Terlampaui' : 'Peringatan Limit Bulanan'
        });
      }

      if (walletListEl) {
        const hexColor = w.hex || '#0284c7';
        const progressPercent = hasMonthlyLimit ? Math.min(percentMonthly, 100) : 0;
        let progressColorClass = 'bg-sky-600';
        if (hasMonthlyLimit) {
          if (percentMonthly >= 100) progressColorClass = 'bg-rose-500';
          else if (percentMonthly >= 80) progressColorClass = 'bg-amber-500';
          else progressColorClass = 'bg-sky-600';
        }

        walletListEl.innerHTML += `
          <div onclick="ui.openWalletActionModal('${w.id}')" role="button" tabindex="0" class="bg-white border border-slate-200/90 hover:border-sky-400 rounded-2xl p-5 shadow-xs hover:shadow-md transition-all flex flex-col justify-between group cascade-item cursor-pointer active:scale-[0.99]" style="animation-delay: ${utils.getSafeStaggerDelay(idx, 0.08, 0.045)}">
            <div class="flex items-start justify-between mb-4">
              <div class="flex items-center gap-3">
                <div class="w-9 h-9 rounded-xl flex items-center justify-center font-bold text-xs shadow-xs" style="background-color: ${hexColor}15; color: ${hexColor}; border: 1px solid ${hexColor}30;">
                  ${w.name.charAt(0).toUpperCase()}
                </div>
                <div>
                  <h3 class="font-bold text-sm text-slate-900 group-hover:text-sky-700 transition">${w.name}</h3>
                  <p class="text-[11px] text-slate-400">Saldo Tersedia</p>
                </div>
              </div>
              ${hasMonthlyLimit ? `
                <span class="text-[10px] font-semibold font-mono px-2 py-0.5 rounded-md ${percentMonthly >= 100 ? 'bg-rose-50 text-rose-700 border border-rose-200' : percentMonthly >= 80 ? 'bg-amber-50 text-amber-700 border border-amber-200' : 'bg-sky-50 text-sky-700 border border-sky-100'}">
                  ${percentMonthly}% Terpakai
                </span>
              ` : `
                <span class="text-[10px] font-medium text-slate-400 bg-slate-50 px-2 py-0.5 rounded-md border border-slate-100">
                  Tanpa Limit
                </span>
              `}
            </div>

            <div class="mb-4">
              <p class="text-2xl font-bold tracking-tight text-slate-900 font-mono">${utils.formatRupiah(remaining)}</p>
            </div>

            <div class="pt-3 border-t border-slate-100 space-y-2">
              <div class="flex justify-between text-[11px] text-slate-500">
                <span>Pengeluaran Bulan Ini</span>
                <span class="font-semibold text-slate-800 font-mono">${utils.formatRupiah(stats.monthlySpent)}</span>
              </div>
              ${hasMonthlyLimit ? `
                <div class="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                  <div class="${progressColorClass} h-1.5 rounded-full transition-all duration-500" style="width: ${progressPercent}%;"></div>
                </div>
                <div class="flex justify-between text-[10px] text-slate-400 font-mono">
                  <span>Limit: ${utils.formatRupiah(monthlyLimit)}</span>
                  <span>Sisa: ${utils.formatRupiah(Math.max(0, monthlyLimit - stats.monthlySpent))}</span>
                </div>
              ` : `
                <div class="text-[10px] text-slate-400">
                  Mingguan: <span class="font-medium text-slate-600 font-mono">${utils.formatRupiah(stats.weeklySpent)}</span>
                </div>
              `}
              <div class="pt-1.5 flex items-center justify-between text-[10px] font-semibold text-sky-600 group-hover:text-sky-700">
                <span>Tekan untuk Transfer / Aksi</span>
                <span class="group-hover:translate-x-0.5 transition-transform">➔</span>
              </div>
            </div>
          </div>
        `;
      }
    });

    this.renderNotifications();

    const selectEl = document.getElementById('tx-wallet');
    if (selectEl) {
      const currentVal = selectEl.value;
      selectEl.innerHTML = state.wallets.map(w => {
        const rem = walletStats[w.id]?.remaining || 0;
        return `<option value="${w.id}">${w.name} (Saldo: ${utils.formatRupiah(rem)})</option>`;
      }).join('');
      if (currentVal && state.wallets.some(w => w.id === currentVal)) {
        selectEl.value = currentVal;
      }
      this.updateExpenseWalletStatus();
    }

    this.renderBanks();
    this.renderModalBankList();
    this.renderCategories();
    this.renderTransactions();
    this.renderModalWalletList();
    this.updateWalletModalUnallocatedHint();
    
    if (!document.querySelector('.tab-content.active')) {
      this.switchTab('dashboard');
    } else {
      this.updateSlidingPill(this.currentTab || 'dashboard');
    }
  },

  renderTransactions() {
    const listEl = document.getElementById('monthly-tx-list');
    const recentListEl = document.getElementById('recent-tx-list');
    const filterTabsContainer = document.getElementById('tx-wallet-filter-tabs');

    // Update status tombol periode filter history jika ada
    const btnPeriodCurrent = document.getElementById('btn-period-current');
    const btnPeriodAll = document.getElementById('btn-period-all');
    const isAllPeriod = state.filterMonth === 'all' && state.filterYear === 'all';
    if (btnPeriodCurrent && btnPeriodAll) {
      if (isAllPeriod) {
        btnPeriodAll.className = "px-2.5 py-1 rounded-lg font-bold transition cursor-pointer bg-white text-slate-900 shadow-xs";
        btnPeriodCurrent.className = "px-2.5 py-1 rounded-lg font-medium transition cursor-pointer text-slate-600 hover:text-slate-900";
      } else {
        btnPeriodCurrent.className = "px-2.5 py-1 rounded-lg font-bold transition cursor-pointer bg-white text-slate-900 shadow-xs";
        btnPeriodAll.className = "px-2.5 py-1 rounded-lg font-medium transition cursor-pointer text-slate-600 hover:text-slate-900";
      }
    }
    
    const runningBalanceMap = new Map();
    const walletFinalBalances = {};

    state.wallets.forEach(wallet => {
      let currentBal = Number(wallet.budget || 0);
      
      const chronoTxs = state.transactions
        .map((tx, idx) => ({ ...tx, realIndex: idx }))
        .filter(tx => tx.walletId === wallet.id || tx.fromWalletId === wallet.id || tx.toWalletId === wallet.id)
        .sort((a, b) => new Date(a.fullDate) - new Date(b.fullDate));

      chronoTxs.forEach(tx => {
        const amt = Number(tx.amount || 0);
        if (tx.type === 'in' || tx.type === 'wallet_alloc') {
          currentBal += amt;
        } else if (tx.type === 'out') {
          currentBal -= amt;
        } else if (tx.type === 'wallet_transfer') {
          if (tx.toWalletId === wallet.id) currentBal += amt;
          if (tx.fromWalletId === wallet.id) currentBal -= amt;
        }
        runningBalanceMap.set(tx.realIndex, currentBal);
      });

      walletFinalBalances[wallet.id] = currentBal;
    });

    const allFilteredTxs = state.transactions
      .map((tx, idx) => ({ ...tx, realIndex: idx }))
      .filter(tx => {
        const d = new Date(tx.fullDate);
        const matchMonth = state.filterMonth === 'all' || d.getMonth() === Number(state.filterMonth);
        const matchYear = state.filterYear === 'all' || d.getFullYear() === Number(state.filterYear);
        return matchMonth && matchYear;
      })
      .sort((a, b) => {
        const timeB = b.fullDate ? new Date(b.fullDate).getTime() : 0;
        const timeA = a.fullDate ? new Date(a.fullDate).getTime() : 0;
        return (timeB - timeA) || (b.realIndex - a.realIndex);
      });

    const buildWalletMutationTable = (wallet, txList, isCompact = false) => {
      let income = 0;
      let expense = 0;
      txList.forEach(tx => {
        const amt = Number(tx.amount || 0);
        if (tx.type === 'in' || tx.type === 'wallet_alloc' || (tx.type === 'wallet_transfer' && tx.toWalletId === wallet.id)) {
          income += amt;
        } else if (tx.type === 'out' || (tx.type === 'wallet_transfer' && tx.fromWalletId === wallet.id)) {
          expense += amt;
        }
      });

      const hex = wallet.hex || '#0284c7';
      const finalBal = walletFinalBalances[wallet.id] ?? Number(wallet.budget || 0);

      if (txList.length === 0) {
        if (isCompact) return '';
        return `
          <div class="bg-white border border-slate-200/90 rounded-2xl shadow-xs overflow-hidden mb-5">
            <div class="px-5 py-3.5 border-b border-slate-100 bg-slate-50/60 flex items-center justify-between">
              <div class="flex items-center gap-3">
                <div class="w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs shadow-xs" style="background-color: ${hex}18; color: ${hex}; border: 1px solid ${hex}30;">
                  ${wallet.name.charAt(0).toUpperCase()}
                </div>
                <div>
                  <h3 class="font-bold text-xs sm:text-sm text-slate-900">${wallet.name}</h3>
                  <p class="text-[10px] text-slate-400">Saldo saat ini: <span class="font-mono font-semibold text-slate-700">${utils.formatRupiah(finalBal)}</span></p>
                </div>
              </div>
              <span class="text-[10px] text-slate-400 italic">Belum ada mutasi</span>
            </div>
            <div class="py-6 text-center text-slate-400 text-xs">
              Tidak ada catatan mutasi transaksi pada rekening ini di periode terpilih.
            </div>
          </div>
        `;
      }

      return `
        <div class="bg-white border border-slate-200/90 rounded-2xl shadow-xs overflow-hidden mb-5 transition-all hover:border-slate-300">
          <div class="px-4 py-3 sm:px-5 sm:py-3.5 border-b border-slate-100 bg-gradient-to-r from-slate-50/80 via-white to-sky-50/20 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div class="flex items-center gap-2.5 sm:gap-3">
              <div class="w-8 h-8 sm:w-9 sm:h-9 rounded-xl flex items-center justify-center font-bold text-xs sm:text-sm shadow-xs flex-shrink-0" style="background-color: ${hex}18; color: ${hex}; border: 1px solid ${hex}30;">
                ${wallet.name.charAt(0).toUpperCase()}
              </div>
              <div class="min-w-0">
                <div class="flex items-center gap-1.5">
                  <h3 class="font-bold text-xs sm:text-sm text-slate-900 truncate">${wallet.name}</h3>
                  <span class="text-[9px] sm:text-[10px] font-semibold font-mono px-1.5 py-0.2 rounded-full bg-slate-100 text-slate-600 border border-slate-200/60 flex-shrink-0">
                    ${txList.length} Mutasi
                  </span>
                </div>
                <p class="text-[10px] sm:text-[11px] text-slate-400 truncate">Saldo saat ini: <span class="font-mono font-semibold text-slate-700">${utils.formatRupiah(finalBal)}</span></p>
              </div>
            </div>

            <div class="flex flex-wrap items-center gap-1.5 sm:gap-2 text-[10px] sm:text-xs font-mono">
              <div class="px-2 py-0.5 rounded-lg bg-emerald-50/80 border border-emerald-100 text-emerald-700">
                <span class="font-sans font-medium text-emerald-600 mr-0.5">Masuk:</span>
                <span class="font-bold">+${utils.formatRupiah(income)}</span>
              </div>
              <div class="px-2 py-0.5 rounded-lg bg-rose-50/80 border border-rose-100 text-rose-700">
                <span class="font-sans font-medium text-rose-600 mr-0.5">Keluar:</span>
                <span class="font-bold">-${utils.formatRupiah(expense)}</span>
              </div>
            </div>
          </div>

          <div class="overflow-x-auto custom-scrollbar">
            <table class="w-full text-left border-collapse text-xs">
              <thead>
                <tr class="bg-slate-50/70 text-slate-500 font-semibold uppercase tracking-wider text-[10px] border-b border-slate-100">
                  <th class="py-2.5 px-3 sm:px-4 w-20 sm:w-24 whitespace-nowrap">Tanggal</th>
                  <th class="py-2.5 px-2 sm:px-4">Keterangan</th>
                  <th class="py-2.5 px-2 sm:px-3 whitespace-nowrap">Dompet</th>
                  <th class="py-2.5 px-3 sm:px-4 text-right whitespace-nowrap">Nominal</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100">
                ${txList.map((tx, idx) => {
                  const isWalletTransfer = tx.type === 'wallet_transfer';
                  const isAlloc = tx.type === 'wallet_alloc';
                  const isIncome = tx.type === 'in' || isAlloc || (isWalletTransfer && tx.toWalletId === wallet.id);
                  const bankObj = state.banks.find(b => b.id === tx.bankId);
                  const bankName = bankObj ? bankObj.name : '';
                  const subBadge = isWalletTransfer
                    ? `<span class="inline-flex items-center text-[9px] font-semibold text-indigo-800 bg-indigo-50 border border-indigo-200/70 px-1.5 py-0.2 rounded">Transfer Dompet</span>`
                    : isAlloc
                      ? `<span class="inline-flex items-center text-[9px] font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200/70 px-1.5 py-0.2 rounded">Sisa Saldo Bank</span>`
                      : (bankName ? `<span class="inline-flex items-center text-[9px] font-semibold text-sky-800 bg-sky-50 border border-sky-200/70 px-1.5 py-0.2 rounded">${bankName}</span>` : '');
                  return `
                    <tr class="hover:bg-sky-50/30 transition-colors group cascade-item" style="animation-delay: ${utils.getSafeStaggerDelay(idx, 0.05, 0.045)}">
                      <td class="py-2.5 px-3 sm:px-4 text-slate-500 font-medium whitespace-nowrap text-[11px] sm:text-xs">
                        ${tx.date}
                      </td>
                      <td class="py-2.5 px-2 sm:px-4 text-slate-900 font-semibold text-xs min-w-0">
                        <div class="flex items-center gap-1.5 min-w-0">
                          <span class="w-1.5 h-1.5 rounded-full flex-shrink-0 ${isWalletTransfer ? 'bg-indigo-500' : (isIncome ? 'bg-emerald-500' : 'bg-rose-500')}"></span>
                          <span class="truncate block max-w-[120px] sm:max-w-xs" title="${tx.desc}">${tx.desc}</span>
                        </div>
                      </td>
                      <td class="py-2.5 px-2 sm:px-3 whitespace-nowrap text-[10px] sm:text-xs">
                        <div class="flex flex-col sm:flex-row sm:items-center gap-1">
                          <span class="inline-flex items-center gap-1 font-medium px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200/60 max-w-[95px] sm:max-w-none truncate">
                            <span class="w-1.5 h-1.5 rounded-full flex-shrink-0" style="background-color: ${hex};"></span>
                            <span class="truncate">${wallet.name}</span>
                          </span>
                          ${subBadge}
                        </div>
                      </td>
                      <td class="py-2.5 px-3 sm:px-4 text-right whitespace-nowrap font-mono text-xs">
                        <div class="inline-flex items-center gap-1.5 justify-end">
                          <span class="font-bold ${isIncome ? 'text-emerald-600' : 'text-slate-900'}">
                            ${isIncome ? '+' : '-'} ${utils.formatRupiah(tx.amount)}
                          </span>
                          <button onclick="app.deleteTransaction(${tx.realIndex})" class="w-5 h-5 rounded hover:bg-rose-50 text-slate-300 hover:text-rose-600 inline-flex items-center justify-center transition opacity-60 group-hover:opacity-100 cursor-pointer" title="Hapus Transaksi">
                            <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                          </button>
                        </div>
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;
    };

    if (recentListEl) {
      if (allFilteredTxs.length === 0) {
        recentListEl.innerHTML = `
          <div class="flex flex-col items-center justify-center py-8 px-4 bg-white border border-slate-200/80 rounded-2xl text-center">
            <p class="text-xs font-semibold text-slate-500">Belum ada aktivitas mutasi transaksi pada bulan ini.</p>
          </div>
        `;
      } else {
        const maxRecent = 10;
        const displayTxs = allFilteredTxs.slice(0, maxRecent);

        let totalIn = 0;
        let totalOut = 0;
        allFilteredTxs.forEach(tx => {
          if (tx.type === 'in' || tx.type === 'bank_in') totalIn += Number(tx.amount || 0);
          else if (tx.type === 'out') totalOut += Number(tx.amount || 0);
        });

        const rowsHTML = displayTxs.map((tx, idx) => {
          const isIncome = tx.type === 'in' || tx.type === 'bank_in' || tx.type === 'wallet_alloc';
          const isTransfer = tx.type === 'transfer';
          const isWalletTransfer = tx.type === 'wallet_transfer';

          let indicatorClass = isTransfer ? 'bg-sky-500' : (isWalletTransfer ? 'bg-indigo-500' : (isIncome ? 'bg-emerald-500' : 'bg-rose-500'));
          let walletBadgeHTML = '';
          let nominalHTML = '';

          if (isTransfer) {
            walletBadgeHTML = `
              <span class="inline-flex items-center gap-1 font-semibold px-2 py-0.5 rounded-lg bg-sky-50 text-sky-700 border border-sky-200 text-[10px]">
                <svg class="w-3 h-3 text-sky-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4"/></svg>
                <span>Transfer Antar Bank</span>
              </span>
            `;
            nominalHTML = `
              <span class="font-bold text-sky-700 font-mono">
                ${utils.formatRupiah(tx.amount)}
              </span>
            `;
          } else if (isWalletTransfer) {
            const fromW = state.wallets.find(w => w.id === tx.fromWalletId);
            const toW = state.wallets.find(w => w.id === tx.toWalletId);
            walletBadgeHTML = `
              <span class="inline-flex items-center gap-1 font-semibold px-2 py-0.5 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10px]">
                <svg class="w-3 h-3 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4"/></svg>
                <span>${fromW?.name || 'Dompet'} ➔ ${toW?.name || 'Dompet'}</span>
              </span>
            `;
            nominalHTML = `
              <span class="font-bold text-indigo-700 font-mono">
                ${utils.formatRupiah(tx.amount)}
              </span>
            `;
          } else if (tx.type === 'bank_in') {
            const bankObj = state.banks.find(b => b.id === tx.bankId);
            walletBadgeHTML = `
              <div class="flex flex-col sm:flex-row sm:items-center gap-1">
                <span class="inline-flex items-center gap-1 font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200/80 px-1.5 py-0.5 rounded text-[10px]">
                  <span>${bankObj ? bankObj.name : 'Bank'}</span>
                </span>
                <span class="inline-flex items-center text-[9px] font-semibold text-amber-800 bg-amber-50 border border-amber-200/70 px-1.5 py-0.2 rounded">Sisa Saldo Bank</span>
              </div>
            `;
            nominalHTML = `
              <span class="font-bold text-emerald-600 font-mono">
                + ${utils.formatRupiah(tx.amount)}
              </span>
            `;
          } else {
            const wallet = state.wallets.find(w => w.id === tx.walletId) || { name: 'Dompet', hex: '#0284c7' };
            const hex = wallet.hex || '#0284c7';
            const bankObj = state.banks.find(b => b.id === tx.bankId);
            const bankName = bankObj ? bankObj.name : '';

            walletBadgeHTML = `
              <div class="flex flex-col sm:flex-row sm:items-center gap-1">
                <span class="inline-flex items-center gap-1 font-medium px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200/60 max-w-[95px] sm:max-w-none truncate">
                  <span class="w-1.5 h-1.5 rounded-full flex-shrink-0" style="background-color: ${hex};"></span>
                  <span class="truncate">${wallet.name}</span>
                </span>
                ${tx.type === 'wallet_alloc'
                  ? `<span class="inline-flex items-center text-[9px] font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200/70 px-1.5 py-0.2 rounded">Alokasi Bank</span>`
                  : (bankName ? `<span class="inline-flex items-center text-[9px] font-semibold text-sky-800 bg-sky-50 border border-sky-200/70 px-1.5 py-0.2 rounded">${bankName}</span>` : '')}
              </div>
            `;
            nominalHTML = `
              <span class="font-bold ${isIncome ? 'text-emerald-600' : 'text-slate-900'} font-mono">
                ${isIncome ? '+' : '-'} ${utils.formatRupiah(tx.amount)}
              </span>
            `;
          }

          return `
            <tr class="hover:bg-sky-50/30 transition-colors group cascade-item" style="animation-delay: ${utils.getSafeStaggerDelay(idx, 0.05, 0.045)}">
              <td class="py-2.5 px-3 sm:px-4 text-slate-500 font-medium whitespace-nowrap text-[11px] sm:text-xs">
                ${tx.date}
              </td>
              <td class="py-2.5 px-2 sm:px-4 text-slate-900 font-semibold text-xs min-w-0">
                <div class="flex items-center gap-1.5 min-w-0">
                  <span class="w-1.5 h-1.5 rounded-full flex-shrink-0 ${indicatorClass}"></span>
                  <span class="truncate block max-w-[120px] sm:max-w-xs" title="${tx.desc}">${tx.desc}</span>
                </div>
              </td>
              <td class="py-2.5 px-2 sm:px-3 whitespace-nowrap text-[10px] sm:text-xs">
                ${walletBadgeHTML}
              </td>
              <td class="py-2.5 px-3 sm:px-4 text-right whitespace-nowrap font-mono text-xs">
                <div class="inline-flex items-center gap-1.5 justify-end">
                  ${nominalHTML}
                  <button onclick="app.deleteTransaction(${tx.realIndex})" class="w-5 h-5 rounded hover:bg-rose-50 text-slate-300 hover:text-rose-600 inline-flex items-center justify-center transition opacity-60 group-hover:opacity-100 cursor-pointer" title="Hapus Transaksi">
                    <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                  </button>
                </div>
              </td>
            </tr>
          `;
        }).join('');

        const footerHTML = allFilteredTxs.length > maxRecent ? `
          <div class="px-4 py-2.5 bg-slate-50/70 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span class="text-[11px] text-slate-400">Menampilkan ${maxRecent} mutasi terbaru dari total ${allFilteredTxs.length} transaksi</span>
            <button type="button" onclick="ui.switchTab('transactions')" class="text-xs font-semibold text-sky-700 hover:text-sky-800 transition inline-flex items-center gap-1 cursor-pointer">
              <span>Lihat Seluruh Mutasi</span>
              <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"></path></svg>
            </button>
          </div>
        ` : '';

        recentListEl.innerHTML = `
          <div class="bg-white border border-slate-200/90 rounded-2xl shadow-xs overflow-hidden transition-all hover:border-slate-300">
            <div class="px-4 py-3 sm:px-5 sm:py-3.5 border-b border-slate-100 bg-gradient-to-r from-slate-50/80 via-white to-sky-50/20 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div class="flex items-center gap-2.5 sm:gap-3">
                <div class="w-8 h-8 sm:w-9 sm:h-9 rounded-xl flex items-center justify-center font-bold text-xs sm:text-sm shadow-xs flex-shrink-0 bg-sky-50 text-sky-700 border border-sky-100">
                  <svg class="w-4 h-4 text-sky-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                </div>
                <div class="min-w-0">
                  <div class="flex items-center gap-1.5">
                    <h3 class="font-bold text-xs sm:text-sm text-slate-900 truncate">Mutasi Rekening Terkini</h3>
                    <span class="text-[9px] sm:text-[10px] font-semibold font-mono px-1.5 py-0.2 rounded-full bg-slate-100 text-slate-600 border border-slate-200/60 flex-shrink-0">
                      ${allFilteredTxs.length} Mutasi
                    </span>
                  </div>
                  <p class="text-[10px] sm:text-[11px] text-slate-400 truncate">Semua dompet • Urut dari transaksi paling baru</p>
                </div>
              </div>

              <div class="flex flex-wrap items-center gap-1.5 sm:gap-2 text-[10px] sm:text-xs font-mono">
                <div class="px-2 py-0.5 rounded-lg bg-emerald-50/80 border border-emerald-100 text-emerald-700">
                  <span class="font-sans font-medium text-emerald-600 mr-0.5">Masuk:</span>
                  <span class="font-bold">+${utils.formatRupiah(totalIn)}</span>
                </div>
                <div class="px-2 py-0.5 rounded-lg bg-rose-50/80 border border-rose-100 text-rose-700">
                  <span class="font-sans font-medium text-rose-600 mr-0.5">Keluar:</span>
                  <span class="font-bold">-${utils.formatRupiah(totalOut)}</span>
                </div>
              </div>
            </div>

            <div class="overflow-x-auto custom-scrollbar">
              <table class="w-full text-left border-collapse text-xs">
                <thead>
                  <tr class="bg-slate-50/70 text-slate-500 font-semibold uppercase tracking-wider text-[10px] border-b border-slate-100">
                    <th class="py-2.5 px-3 sm:px-4 w-20 sm:w-24 whitespace-nowrap">Tanggal</th>
                    <th class="py-2.5 px-2 sm:px-4">Keterangan</th>
                    <th class="py-2.5 px-2 sm:px-3 whitespace-nowrap">Dompet</th>
                    <th class="py-2.5 px-3 sm:px-4 text-right whitespace-nowrap">Nominal</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-100">
                  ${rowsHTML}
                </tbody>
              </table>
            </div>
            ${footerHTML}
          </div>
        `;
      }
    }

    if (!listEl) return;

    if (filterTabsContainer) {
      const activeAll = this.selectedTxWalletTab === 'all' 
        ? 'bg-sky-600 text-white shadow-xs font-semibold' 
        : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200/80 font-medium';

      let filterBtnsHTML = `
        <button type="button" onclick="ui.setTxWalletFilter('all')" class="px-3 py-1.5 rounded-xl text-xs transition cursor-pointer flex items-center gap-1.5 ${activeAll}">
          <span>Semua Dompet</span>
          <span class="text-[10px] px-1.5 py-0.2 rounded-full ${this.selectedTxWalletTab === 'all' ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600 font-mono'}">${allFilteredTxs.length}</span>
        </button>
      `;

      state.wallets.forEach(w => {
        const count = allFilteredTxs.filter(tx => tx.walletId === w.id || tx.fromWalletId === w.id || tx.toWalletId === w.id).length;
        const isActive = this.selectedTxWalletTab === w.id;
        const btnClass = isActive 
          ? 'bg-sky-600 text-white shadow-xs font-semibold' 
          : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200/80 font-medium';
        const hex = w.hex || '#0284c7';

        filterBtnsHTML += `
          <button type="button" onclick="ui.setTxWalletFilter('${w.id}')" class="px-3 py-1.5 rounded-xl text-xs transition cursor-pointer flex items-center gap-1.5 ${btnClass}">
            <span class="w-2 h-2 rounded-full" style="background-color: ${isActive ? '#ffffff' : hex};"></span>
            <span>${w.name}</span>
            <span class="text-[10px] px-1.5 py-0.2 rounded-full ${isActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600 font-mono'}">${count}</span>
          </button>
        `;
      });

      filterTabsContainer.innerHTML = filterBtnsHTML;
    }

    const targetWallets = this.selectedTxWalletTab === 'all' 
      ? state.wallets 
      : state.wallets.filter(w => w.id === this.selectedTxWalletTab);

    if (allFilteredTxs.length === 0) {
      listEl.innerHTML = `
        <div class="flex flex-col items-center justify-center py-12 px-4 bg-white border border-slate-200/80 rounded-2xl text-center">
          <div class="w-12 h-12 rounded-full bg-sky-50 border border-sky-100 flex items-center justify-center text-sky-500 mb-3">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path>
            </svg>
          </div>
          <p class="text-sm font-semibold text-slate-700">Belum ada catatan mutasi transaksi pada periode ini</p>
          <p class="text-xs text-slate-400 mt-1 max-w-xs">Data mutasi pada bulan yang dipilih masih kosong. Tambahkan transaksi baru untuk memulai pembukuan.</p>
        </div>
      `;
      return;
    }

    let tablesHTML = '';
    targetWallets.forEach(wallet => {
      const walletTxs = allFilteredTxs.filter(tx => tx.walletId === wallet.id || tx.fromWalletId === wallet.id || tx.toWalletId === wallet.id);
      tablesHTML += buildWalletMutationTable(wallet, walletTxs, false);
    });

    listEl.innerHTML = tablesHTML;
  }
};
