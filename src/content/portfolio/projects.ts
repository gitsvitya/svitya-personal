import madBurglarCatLogo from "../../images/portfolio/projects/madburglarcat/logo.png";
import madBurglarCatOrderProcessPreview from "../../images/portfolio/projects/madburglarcat/materials/order-process-preview.png";
import madBurglarCatSalesSummaryPreview from "../../images/portfolio/projects/madburglarcat/materials/sales-summary-preview.png";
import madBurglarCatCatalogPreview from "../../images/portfolio/projects/madburglarcat/materials/catalog-preview.png";
import madBurglarCatProductRangePreview from "../../images/portfolio/projects/madburglarcat/materials/product-range-preview.png";
import madBurglarCatProductRangeEnPreview from "../../images/portfolio/projects/madburglarcat/materials/product-range-en-preview.png";
import madBurglarCatProductPreview from "../../images/portfolio/projects/madburglarcat/materials/everything-is-fine-preview.png";
import madBurglarCatCheckoutPreview from "../../images/portfolio/projects/madburglarcat/materials/everything-is-fine-checkout-preview.png";
import madBurglarCatTrademarkPreview from "../../images/portfolio/projects/madburglarcat/materials/trademark-certificate-1222341-preview.png";
import mappngoLogo from "../../images/portfolio/projects/mappngo/logo.png";
import mappngoScreensPreview from "../../images/portfolio/projects/mappngo/materials/final-test-screens-preview.png";
import mappngoScreensEnPreview from "../../images/portfolio/projects/mappngo/materials/final-test-screens-en-preview.png";
import mappngoStickerPreview from "../../images/portfolio/projects/mappngo/materials/souvenir-sticker-preview.png";
import mappngoHomepageRuPreview from "../../images/portfolio/projects/mappngo/materials/homepage-ru-preview.png";
import mappngoHomepageEnPreview from "../../images/portfolio/projects/mappngo/materials/homepage-en-preview.png";
import mappngoFaqRuPreview from "../../images/portfolio/projects/mappngo/materials/faq-ru-preview.png";
import mappngoFaqEnPreview from "../../images/portfolio/projects/mappngo/materials/faq-en-preview.png";
import veniviLogo from "../../images/portfolio/projects/venivi/logo.png";
import veniviHomepagePreview from "../../images/portfolio/projects/venivi/materials/retro-homepage-preview.png";
import veniviContestPreview from "../../images/portfolio/projects/venivi/materials/contest-xbox-one-preview.png";
import veniviProjectResultsPreview from "../../images/portfolio/projects/venivi/materials/project-results-preview.png";
import type { CompanyId } from "../../types/domain";
import type { CompanyRecord } from "./types";

const madBurglarCatOrderProcessAssets = {
  previewSrc: madBurglarCatOrderProcessPreview,
  fullImageSrc: "/materials/projects/madburglarcat/order-process.png",
};

const madBurglarCatSalesSummaryImage = "/materials/projects/madburglarcat/sales-summary.png";
const madBurglarCatSalesSummaryAssets = {
  previewSrc: madBurglarCatSalesSummaryPreview,
  fullImageSrc: madBurglarCatSalesSummaryImage,
  fileSrc: "/materials/projects/madburglarcat/sales-summary.pdf",
  imageDownloadSrc: madBurglarCatSalesSummaryImage,
};

const veniviProjectResultsAssets = {
  previewSrc: veniviProjectResultsPreview,
  fullImageSrc: veniviProjectResultsPreview,
  fileSrc: "/materials/projects/venivi/project-results.pdf",
  imageDownloadSrc: "/materials/projects/venivi/project-results.png",
};

export const PROJECT_COMPANIES = {
  MBC: {
    id: "MBC",
    slug: "madburglarcat",
    section: "projects",
    logo: madBurglarCatLogo,
    materials: {
      enabled: true,
      items: [
        {
          type: "document",
          assets: {
            ru: {
              previewSrc: madBurglarCatCatalogPreview,
              fullImageSrc: madBurglarCatCatalogPreview,
              fileSrc: "/materials/projects/madburglarcat/catalog.pdf",
            },
            en: {
              previewSrc: madBurglarCatCatalogPreview,
              fullImageSrc: madBurglarCatCatalogPreview,
              fileSrc: "/materials/projects/madburglarcat/catalog.pdf",
            },
          },
          title: {
            ru: "Каталог товаров",
            en: "Product catalog",
          },
          description: {
            ru: "Каталог изделий, ссылка для индивидуального заказа и отзывы покупателей.",
            en: "A product catalog, a link for custom orders and customer reviews. PDF in Russian.",
          },
        },
        {
          type: "image",
          assets: {
            ru: {
              previewSrc: madBurglarCatProductRangePreview,
              fullImageSrc: "/materials/projects/madburglarcat/product-range.png",
            },
            en: {
              previewSrc: madBurglarCatProductRangeEnPreview,
              fullImageSrc: "/materials/projects/madburglarcat/product-range-en.png",
            },
          },
          title: { ru: "Товарная сетка", en: "Product range" },
          description: {
            ru: "Футболки, полотенца и аксессуары Mad Burglar Cat. На фотографиях видны принты и расцветки, рядом указаны размеры футболок и полотенец.",
            en: "T-shirts, towels and accessories by Mad Burglar Cat, with photos of the prints and colors and sizes for the T-shirts and towels.",
          },
        },
        {
          type: "document",
          assets: {
            ru: {
              previewSrc: madBurglarCatProductPreview,
              fullImageSrc: madBurglarCatProductPreview,
              fileSrc: "/materials/projects/madburglarcat/everything-is-fine.pdf",
            },
            en: {
              previewSrc: madBurglarCatProductPreview,
              fullImageSrc: madBurglarCatProductPreview,
              fileSrc: "/materials/projects/madburglarcat/everything-is-fine.pdf",
            },
          },
          title: {
            ru: "Карточка товара",
            en: "Product page",
          },
          description: {
            ru: "Страница изделия с описанием, размерной сеткой, сроком изготовления и рекомендациями по уходу. Здесь можно выбрать размер и перейти к заказу.",
            en: "A product page with a description, size chart, production time and care instructions, plus size selection and a link to checkout. PDF in Russian.",
          },
        },
        {
          type: "document",
          assets: {
            ru: {
              previewSrc: madBurglarCatCheckoutPreview,
              fullImageSrc: madBurglarCatCheckoutPreview,
              fileSrc: "/materials/projects/madburglarcat/everything-is-fine-checkout.pdf",
            },
            en: {
              previewSrc: madBurglarCatCheckoutPreview,
              fullImageSrc: madBurglarCatCheckoutPreview,
              fileSrc: "/materials/projects/madburglarcat/everything-is-fine-checkout.pdf",
            },
          },
          title: {
            ru: "Оформление заказа",
            en: "Checkout",
          },
          description: {
            ru: "Пример оформления заказа: параметры изделия, данные получателя, комментарий и промокод. Доставка рассчитывалась по тарифам СДЭК с учётом способа доставки, количества изделий и адреса или пункта выдачи. Оплата картой и через Систему быстрых платежей (СБП) проходила через ЮКассу.",
            en: "A checkout example with product options, recipient details, a comment field and a promo code. Delivery costs were calculated using CDEK rates, based on the delivery method, number of items and address or pickup point. YooKassa handled card payments and payments through Russia’s Faster Payments System (SBP). PDF in Russian.",
          },
        },
        {
          type: "document",
          assets: {
            ru: {
              previewSrc: madBurglarCatTrademarkPreview,
              fullImageSrc: madBurglarCatTrademarkPreview,
              fileSrc: "/materials/projects/madburglarcat/trademark-certificate-1222341.pdf",
            },
            en: {
              previewSrc: madBurglarCatTrademarkPreview,
              fullImageSrc: madBurglarCatTrademarkPreview,
              fileSrc: "/materials/projects/madburglarcat/trademark-certificate-1222341.pdf",
            },
          },
          title: {
            ru: "Свидетельство на товарный знак",
            en: "Trademark certificate",
          },
          description: {
            ru: "Свидетельство Роспатента о регистрации товарного знака Mad Burglar Cat.",
            en: "The Rospatent certificate for the Mad Burglar Cat trademark registration. PDF in Russian.",
          },
        },
        {
          type: "document",
          assets: { ru: madBurglarCatSalesSummaryAssets, en: madBurglarCatSalesSummaryAssets },
          title: {
            ru: "Итоги продаж за 2024–2026 годы",
            en: "Sales summary, 2024–2026",
          },
          description: {
            ru: "Инфографика о покупателях, самых популярных товарах, способах доставки и доле возвратов. Средний чек приведён как оценка.",
            en: "An infographic about the shop’s customers, bestsellers, delivery methods and return rate. The average order value is an estimate. In Russian.",
          },
        },
        {
          type: "image",
          assets: { ru: madBurglarCatOrderProcessAssets, en: madBurglarCatOrderProcessAssets },
          title: {
            ru: "BPMN-модель процессов Mad Burglar Cat",
            en: "BPMN model of Mad Burglar Cat’s operations",
          },
          description: {
            ru: "Схема показывает, как команда запускала новые изделия и выполняла заказы. По ней можно проследить действия покупателя, магазина, платёжного сервиса и СДЭК от выбора модели до вручения посылки.",
            en: "The model shows how the team launched new products and fulfilled orders. It maps the roles of the customer, shop, payment provider and CDEK from product selection to delivery. Diagram in Russian.",
          },
        },
      ],
    },
    translations: {
      ru: {
        year: "2024 → настоящее время",
        name: "Mad Burglar Cat",
        title: "Основатель",
        about:
          "Мой проект одежды и текстиля для дома с интернет-магазином. Сначала над ним работала полноценная команда. Сейчас проект находится на стадии трансформации.",
        results:
          "За время проекта запустил 10+ товарных позиций и организовал обработку 100+ заказов — от оформления до отправки покупателям.",
      },
      en: {
        year: "2024 → present",
        name: "Mad Burglar Cat",
        title: "Founder",
        about:
          "My clothing and home textiles project, with an online store. We initially worked with a full team. The project is now in transition.",
        results:
          "Over the course of the project, I launched 10+ products and organized the processing of 100+ orders, from checkout to dispatch.",
      },
    },
  },
  MNG: {
    id: "MNG",
    slug: "mappngo",
    section: "projects",
    logo: mappngoLogo,
    materials: {
      enabled: true,
      items: [
        {
          type: "document",
          assets: {
            ru: {
              previewSrc: mappngoScreensPreview,
              fullImageSrc: mappngoScreensPreview,
              fileSrc: "/materials/projects/mappngo/final-test-screens.pdf",
            },
            en: {
              previewSrc: mappngoScreensEnPreview,
              fullImageSrc: mappngoScreensEnPreview,
              fileSrc: "/materials/projects/mappngo/final-test-screens-en.pdf",
            },
          },
          title: { ru: "Тестовые экраны", en: "Test screens" },
          description: {
            ru: "Экраны MappNgo: от регистрации и поиска маршрута до создания собственной прогулки и её завершения.",
            en: "MappNgo screens, from signing up and finding a route to creating a walk and completing it.",
          },
        },
        {
          type: "document",
          assets: {
            ru: {
              previewSrc: mappngoStickerPreview,
              fullImageSrc: mappngoStickerPreview,
              fileSrc: "/materials/projects/mappngo/souvenir-sticker.pdf",
            },
            en: {
              previewSrc: mappngoStickerPreview,
              fullImageSrc: mappngoStickerPreview,
              fileSrc: "/materials/projects/mappngo/souvenir-sticker.pdf",
            },
          },
          title: {
            ru: "Шаблон наклеек",
            en: "Sticker template",
          },
          description: {
            ru: "Сувенирные наклейки для тестеров, которые участвовали в тестировании MVP.",
            en: "Souvenir stickers for testers who took part in MVP testing.",
          },
        },
        {
          type: "document",
          assets: {
            ru: {
              previewSrc: mappngoHomepageRuPreview,
              fullImageSrc: mappngoHomepageRuPreview,
              fileSrc: "/materials/projects/mappngo/homepage-ru.pdf",
            },
            en: {
              previewSrc: mappngoHomepageEnPreview,
              fullImageSrc: mappngoHomepageEnPreview,
              fileSrc: "/materials/projects/mappngo/homepage-en.pdf",
            },
          },
          title: { ru: "Архивная главная страница", en: "Archived website homepage" },
          description: {
            ru: "Архивная страница с описанием идеи и функций MappNgo. В ней есть формулировка о доступности приложения в App Store, которая расходится с фактической историей проекта: MVP тестировали среди ограниченного круга тестеров, публичного запуска не было.",
            en: "An archived page describing the MappNgo concept and features. Its wording about App Store availability differs from the project’s actual history: the MVP was tested with a limited group of testers and never launched publicly.",
          },
        },
        {
          type: "document",
          assets: {
            ru: {
              previewSrc: mappngoFaqRuPreview,
              fullImageSrc: mappngoFaqRuPreview,
              fileSrc: "/materials/projects/mappngo/faq-ru.pdf",
            },
            en: {
              previewSrc: mappngoFaqEnPreview,
              fullImageSrc: mappngoFaqEnPreview,
              fileSrc: "/materials/projects/mappngo/faq-en.pdf",
            },
          },
          title: { ru: "Архивные вопросы и ответы", en: "Archived questions and answers" },
          description: {
            ru: "Архивные вопросы и ответы о MappNgo. Приложение планировалось выпустить только в App Store, но до публичного запуска проект не дошёл.",
            en: "Archived questions and answers about MappNgo. The app was planned for release exclusively on the App Store, but the project closed before a public launch.",
          },
        },
      ],
    },
    translations: {
      ru: {
        year: "2019 → 2020",
        name: "MappNgo",
        title: "Основатель",
        about:
          "Проект приложения для iOS, где можно было находить городские маршруты для прогулок, создавать свои и делиться ими.",
        results:
          "Команда разработала MVP для iOS, и мы протестировали его среди ограниченного круга тестеров. До публичного запуска проект не дошёл: в 2020 году он закрылся на фоне ограничений COVID-19. Ниже — тестовые экраны и архивные материалы.",
      },
      en: {
        year: "2019 → 2020",
        name: "MappNgo",
        title: "Founder",
        about:
          "An iOS app project for finding city walking routes, creating your own and sharing them.",
        results:
          "The team developed an iOS MVP, which we tested with a limited group of testers. The project closed in 2020 amid COVID-19 restrictions, before a public launch. Test screens and archived materials are below.",
      },
    },
  },
  VNV: {
    id: "VNV",
    slug: "venivi",
    section: "projects",
    logo: veniviLogo,
    materials: {
      enabled: true,
      items: [
        {
          type: "document",
          assets: {
            ru: {
              previewSrc: veniviHomepagePreview,
              fullImageSrc: veniviHomepagePreview,
              fileSrc: "/materials/projects/venivi/retro-homepage.pdf",
            },
            en: {
              previewSrc: veniviHomepagePreview,
              fullImageSrc: veniviHomepagePreview,
              fileSrc: "/materials/projects/venivi/retro-homepage.pdf",
            },
          },
          title: {
            ru: "Главная страница сайта",
            en: "Website homepage",
          },
          description: {
            ru: "Архивный экран главной страницы с несколькими конкурсами. Здесь также видны вход в личный кабинет и баланс внутренних монет.",
            en: "An archived homepage showing several contests, account sign-in and an internal coin balance. PDF in Russian.",
          },
        },
        {
          type: "document",
          assets: {
            ru: {
              previewSrc: veniviContestPreview,
              fullImageSrc: veniviContestPreview,
              fileSrc: "/materials/projects/venivi/contest-xbox-one.pdf",
            },
            en: {
              previewSrc: veniviContestPreview,
              fullImageSrc: veniviContestPreview,
              fileSrc: "/materials/projects/venivi/contest-xbox-one.pdf",
            },
          },
          title: {
            ru: "Страница конкурса",
            en: "Contest page",
          },
          description: {
            ru: "Архивный экран конкурса: правила участия, число участников, время до завершения и комментарии.",
            en: "An archived contest page with entry instructions, a participant count, a countdown and comments. PDF in Russian.",
          },
        },
        {
          type: "document",
          assets: { ru: veniviProjectResultsAssets, en: veniviProjectResultsAssets },
          title: { ru: "Итоги проекта Venivi", en: "Venivi project results" },
          description: {
            ru: "Инфографика о клиентах, мероприятиях и участниках турниров Venivi. Графики показывают активную аудиторию за день и месяц и удержание на 30-й день.",
            en: "An infographic covering Venivi’s clients, events and tournament participants, with charts showing daily and monthly active users and day-30 retention. In Russian.",
          },
        },
      ],
    },
    translations: {
      ru: {
        year: "2013 → 2014",
        name: "Venivi",
        title: "Сооснователь",
        about:
          "Площадка, где рекламодатели привлекали аудиторию с помощью конкурсов, розыгрышей и киберспортивных турниров.",
        results:
          "За неполный год площадка привлекла 30+ B2B-клиентов. Мы провели 10+ мероприятий, включая 3 киберспортивных турнира, на которых суммарно было 300+ участников. Число активных пользователей достигало примерно 1\u00a0000 в день и 7\u00a0000 в месяц; удержание на 30-й день составляло 16%. В 2014 году проект закрылся после ужесточения правил конкурсов в VK.com, откуда приходил основной трафик.",
      },
      en: {
        year: "2013 → 2014",
        name: "Venivi",
        title: "Co-founder",
        about:
          "A platform where advertisers reached new audiences through contests, giveaways and esports tournaments.",
        results:
          "In under a year, the platform attracted 30+ B2B clients. We ran 10+ events, including 3 esports tournaments with 300+ participants combined. The audience reached around 1,000 daily and 7,000 monthly active users, with 16% day-30 retention. The project closed in 2014 after VK.com tightened contest rules, affecting our main source of traffic.",
      },
    },
  },
} satisfies Partial<Record<CompanyId, CompanyRecord>>;
