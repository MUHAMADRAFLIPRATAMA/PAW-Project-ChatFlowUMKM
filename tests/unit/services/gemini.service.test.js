const config = require('../../../config/gemini');
const productModel = require('../../../models/productModel');
const geminiService = require('../../../services/gemini.service');
const orderService = require('../../../services/order.service');
const products = require('../../fixtures/products');

describe('gemini.service', () => {
  afterEach(() => vi.restoreAllMocks());

  it('membangun context katalog dari produk yang tersedia', async () => {
    vi.spyOn(productModel, 'getAll').mockResolvedValue(products);

    await expect(geminiService.buildCatalogContext()).resolves.toContain('Kopi Susu');
    expect(productModel.getAll).toHaveBeenCalledOnce();
  });

  it('menandai context katalog sebagai unavailable saat database gagal', async () => {
    vi.spyOn(productModel, 'getAll').mockRejectedValue(new Error('database unavailable'));

    await expect(geminiService.buildCatalogContext()).rejects.toMatchObject({ status: 503 });
  });

  it('meminta jawaban AI dengan context katalog dan history', async () => {
    vi.spyOn(productModel, 'getAll').mockResolvedValue(products);
    const fetchMock = vi.spyOn(global, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({ candidates: [{ content: { parts: [{ text: 'Katalog berisi kopi.' }] } }] })
    });

    await expect(geminiService.ask('Apa produknya?', [{ role: 'user', text: 'Halo' }]))
      .resolves.toEqual({ reply: 'Katalog berisi kopi.', model: config.model });

    const payload = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(payload.contents).toHaveLength(2);
    expect(payload.systemInstruction.parts[0].text).toContain('Kopi Susu');
  });

  it('membuat pesanan dari chat AI memakai harga dari database', async () => {
    vi.spyOn(productModel, 'getAll').mockResolvedValue(products);
    const createOrder = vi.spyOn(orderService, 'createOrder').mockResolvedValue({
      items: [{ name: 'Kopi Susu', price: 18000, quantity: 2 }],
      total: 36000,
      customer: 'Budi',
      notified: true
    });
    vi.spyOn(global, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({
        candidates: [{
          content: {
            parts: [{
              text: JSON.stringify({
                isOrder: true,
                customer: 'Budi',
                note: '',
                items: [{ name: 'kopi susu', quantity: 2 }]
              })
            }]
          }
        }]
      })
    });

    const result = await geminiService.ask('saya mau pesan 2 kopi susu');

    expect(createOrder).toHaveBeenCalledWith({
      items: [{ name: 'Kopi Susu', price: 18000, quantity: 2 }],
      customer: 'Budi',
      note: 'Pesanan dari Chat AI'
    });
    expect(result.reply).toMatch(/2x Kopi Susu/);
    expect(result.order.total).toBe(36000);
  });

  it('menolak request saat API key tidak tersedia', async () => {
    const originalKey = config.apiKey;
    config.apiKey = '';

    await expect(geminiService.ask('Apa produknya?')).rejects.toMatchObject({
      status: 503,
      message: expect.stringMatching(/belum dikonfigurasi/i)
    });

    config.apiKey = originalKey;
  });

  it('mengubah kegagalan API Gemini menjadi error terstruktur', async () => {
    vi.spyOn(productModel, 'getAll').mockResolvedValue(products);
    vi.spyOn(global, 'fetch').mockResolvedValue({
      ok: false,
      status: 429,
      json: async () => ({ error: { message: 'rate limited' } })
    });

    await expect(geminiService.ask('Apa produknya?')).rejects.toMatchObject({
      status: 429,
      message: expect.stringMatching(/Kuota/)
    });
  });
});
