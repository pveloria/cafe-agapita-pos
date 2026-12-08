/*M!999999\- enable the sandbox mode */ 
-- MariaDB dump 10.19  Distrib 10.11.19-MariaDB, for Win64 (AMD64)
--
-- Host: localhost    Database: new_cafe_agapita_db
-- ------------------------------------------------------
-- Server version	10.11.19-MariaDB

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Temporary table structure for view `analytics_daily_sales`
--

DROP TABLE IF EXISTS `analytics_daily_sales`;
/*!50001 DROP VIEW IF EXISTS `analytics_daily_sales`*/;
SET @saved_cs_client     = @@character_set_client;
SET character_set_client = utf8mb4;
/*!50001 CREATE VIEW `analytics_daily_sales` AS SELECT
 NULL AS `sale_date`,
 NULL AS `total_transactions`,
 NULL AS `total_revenue` */;
SET character_set_client = @saved_cs_client;

--
-- Temporary table structure for view `analytics_top_items`
--

DROP TABLE IF EXISTS `analytics_top_items`;
/*!50001 DROP VIEW IF EXISTS `analytics_top_items`*/;
SET @saved_cs_client     = @@character_set_client;
SET character_set_client = utf8mb4;
/*!50001 CREATE VIEW `analytics_top_items` AS SELECT
 NULL AS `item_name`,
 NULL AS `total_quantity_sold`,
 NULL AS `total_revenue_generated` */;
SET character_set_client = @saved_cs_client;

--
-- Table structure for table `audit_logs`
--

DROP TABLE IF EXISTS `audit_logs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `audit_logs` (
  `log_id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `user_id` int(10) unsigned DEFAULT NULL,
  `action_type` varchar(50) NOT NULL,
  `table_name` varchar(50) NOT NULL,
  `record_id` int(10) unsigned DEFAULT NULL,
  `old_values` text DEFAULT NULL,
  `new_values` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`log_id`),
  KEY `fk_audit_user` (`user_id`),
  CONSTRAINT `fk_audit_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=732 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `audit_logs`
--

LOCK TABLES `audit_logs` WRITE;
/*!40000 ALTER TABLE `audit_logs` DISABLE KEYS */;
INSERT INTO `audit_logs` VALUES
(1,4,'login','user',4,NULL,NULL,'2026-11-12 10:07:19'),
(2,4,'login','user',4,NULL,NULL,'2026-11-12 10:10:28'),
(3,4,'login','user',4,NULL,NULL,'2026-11-12 10:17:19'),
(4,4,'login','user',4,NULL,NULL,'2026-11-12 10:18:51'),
(5,4,'login','user',4,NULL,NULL,'2026-11-12 10:19:39'),
(6,4,'login','user',4,NULL,NULL,'2026-11-12 10:20:14'),
(7,4,'login','user',4,NULL,NULL,'2026-11-12 10:20:54'),
(8,4,'login','user',4,NULL,NULL,'2026-11-12 10:21:37'),
(9,4,'login','user',4,NULL,NULL,'2026-11-12 10:22:22'),
(10,4,'login','user',4,NULL,NULL,'2026-11-12 10:22:49'),
(11,4,'login','user',4,NULL,NULL,'2026-11-12 10:22:55'),
(12,4,'login','user',4,NULL,NULL,'2026-11-12 10:42:27'),
(13,4,'login','user',4,NULL,NULL,'2026-11-12 10:46:44'),
(14,5,'login','user',5,NULL,NULL,'2026-11-12 10:48:05'),
(15,4,'login','user',4,NULL,NULL,'2026-11-12 10:48:20'),
(16,4,'login','user',4,NULL,NULL,'2026-11-12 10:53:10'),
(17,4,'login','user',4,NULL,NULL,'2026-11-12 10:53:28'),
(18,5,'login','user',5,NULL,NULL,'2026-11-12 10:53:58'),
(19,4,'login','user',4,NULL,NULL,'2026-11-12 10:54:14'),
(20,4,'login','user',4,NULL,NULL,'2026-11-12 10:56:01'),
(21,5,'login','user',5,NULL,NULL,'2026-11-12 10:56:10'),
(22,4,'login','user',4,NULL,NULL,'2026-11-12 10:58:52'),
(23,4,'login','user',4,NULL,NULL,'2026-11-12 10:59:00'),
(24,5,'login','user',5,NULL,NULL,'2026-11-12 11:00:13'),
(25,4,'login','user',4,NULL,NULL,'2026-11-12 11:07:52'),
(26,4,'login','user',4,NULL,NULL,'2026-11-12 11:09:20'),
(27,4,'login','user',4,NULL,NULL,'2026-11-12 11:59:16'),
(28,4,'login','user',4,NULL,NULL,'2026-11-12 12:02:52'),
(29,4,'login','user',4,NULL,NULL,'2026-11-12 12:07:56'),
(30,4,'login','user',4,NULL,NULL,'2026-11-12 12:15:05'),
(31,4,'login','user',4,NULL,NULL,'2026-11-12 12:38:29'),
(32,5,'login','user',5,NULL,NULL,'2026-11-12 12:39:21'),
(33,5,'login','user',5,NULL,NULL,'2026-11-12 12:39:28'),
(34,4,'login','user',4,NULL,NULL,'2026-11-12 12:57:24'),
(35,4,'login','user',4,NULL,NULL,'2026-11-12 12:58:10'),
(36,5,'login','user',5,NULL,NULL,'2026-11-12 13:27:14'),
(37,4,'login','user',4,NULL,NULL,'2026-11-12 13:28:42'),
(38,5,'login','user',5,NULL,NULL,'2026-11-12 13:28:43'),
(39,4,'login','user',4,NULL,NULL,'2026-11-12 15:11:31'),
(40,4,'login','user',4,NULL,NULL,'2026-11-12 15:14:04'),
(41,4,'login','user',4,NULL,NULL,'2026-11-12 15:14:40'),
(42,4,'login','user',4,NULL,NULL,'2026-11-12 15:15:11'),
(43,4,'login','user',4,NULL,NULL,'2026-11-12 15:18:44'),
(44,4,'login','user',4,NULL,NULL,'2026-11-12 15:19:07'),
(45,4,'login','user',4,NULL,NULL,'2026-11-12 15:19:54'),
(46,4,'login','user',4,NULL,NULL,'2026-11-12 15:20:19'),
(47,4,'login','user',4,NULL,NULL,'2026-11-12 15:21:17'),
(48,4,'login','user',4,NULL,NULL,'2026-11-12 15:21:48'),
(49,4,'login','user',4,NULL,NULL,'2026-11-12 15:25:18'),
(50,4,'login','user',4,NULL,NULL,'2026-11-12 15:26:00'),
(51,4,'login','user',4,NULL,NULL,'2026-11-12 15:26:33'),
(52,4,'login','user',4,NULL,NULL,'2026-11-12 15:27:37'),
(53,4,'login','user',4,NULL,NULL,'2026-11-12 15:28:08'),
(54,4,'login','user',4,NULL,NULL,'2026-11-12 15:31:57'),
(55,4,'login','user',4,NULL,NULL,'2026-11-12 15:33:47'),
(56,4,'login','user',4,NULL,NULL,'2026-11-12 15:34:54'),
(57,4,'login','user',4,NULL,NULL,'2026-11-12 15:35:19'),
(58,4,'login','user',4,NULL,NULL,'2026-11-12 15:36:12'),
(59,4,'login','user',4,NULL,NULL,'2026-11-12 15:36:42'),
(60,4,'login','user',4,NULL,NULL,'2026-11-12 15:39:36'),
(61,4,'login','user',4,NULL,NULL,'2026-11-12 15:40:00'),
(62,4,'login','user',4,NULL,NULL,'2026-11-12 15:42:23'),
(63,4,'login','user',4,NULL,NULL,'2026-11-12 15:43:08'),
(64,4,'login','user',4,NULL,NULL,'2026-11-15 03:41:02'),
(65,4,'login','user',4,NULL,NULL,'2026-11-15 10:39:18'),
(66,4,'login','user',4,NULL,NULL,'2026-11-15 10:42:54'),
(67,4,'login','user',4,NULL,NULL,'2026-11-15 10:43:31'),
(68,4,'login','user',4,NULL,NULL,'2026-11-15 10:45:33'),
(69,4,'login','user',4,NULL,NULL,'2026-11-15 10:48:12'),
(70,4,'login','user',4,NULL,NULL,'2026-11-15 10:50:02'),
(71,4,'login','user',4,NULL,NULL,'2026-11-15 10:50:10'),
(72,4,'waste.record','inventory_item',1,NULL,'{\"quantity\":2,\"reason\":\"Expired\",\"unit_cost\":15.5,\"recorded_by\":4}','2026-11-15 10:50:10'),
(73,4,'login','user',4,NULL,NULL,'2026-11-15 10:50:41'),
(74,4,'breakage.record','inventory_item',NULL,NULL,'{\"item_name\":\"Wine Glass - Red\",\"quantity\":1,\"description\":\"Dropped while cleaning\",\"staff_id\":5,\"recorded_by\":4}','2026-11-15 10:50:41'),
(75,4,'login','user',4,NULL,NULL,'2026-11-15 10:53:48'),
(76,4,'login','user',4,NULL,NULL,'2026-11-15 10:56:13'),
(77,4,'waste.update','waste_record',6,NULL,'{\"quantity\":3,\"reason\":\"Expired - edited\",\"unit_cost\":15.5,\"recorded_by\":4}','2026-11-15 10:56:13'),
(78,4,'breakage.update','breakage_record',6,NULL,'{\"item_name\":\"Wine Glass - Red (Large)\",\"quantity\":2,\"description\":\"Dropped while cleaning\",\"staff_id\":5,\"recorded_by\":4}','2026-11-15 10:56:13'),
(79,4,'login','user',4,NULL,NULL,'2026-11-15 10:56:38'),
(80,4,'breakage.record','inventory_item',2,NULL,'{\"item_name\":\"\",\"quantity\":3,\"description\":\"Broken during prep\",\"staff_id\":5,\"recorded_by\":4}','2026-11-15 10:56:38'),
(81,4,'login','user',4,NULL,NULL,'2026-11-15 11:10:02'),
(82,4,'login','user',4,NULL,NULL,'2026-11-15 11:16:55'),
(83,4,'waste.record','inventory_item',1,NULL,'{\"quantity\":1,\"reason\":\"Test item_name passthrough\",\"unit_cost\":10,\"recorded_by\":4}','2026-11-15 11:16:55'),
(84,4,'login','user',4,NULL,NULL,'2026-11-15 11:27:49'),
(85,4,'waste.record','inventory_item',1,NULL,'{\"quantity\":2,\"reason\":\"E2E test\",\"unit_cost\":null,\"recorded_by\":4}','2026-11-15 11:27:49'),
(86,4,'breakage.record','inventory_item',NULL,NULL,'{\"item_name\":\"Glass Carafe\",\"quantity\":1,\"description\":\"Knocked over\",\"staff_id\":5,\"recorded_by\":4}','2026-11-15 11:27:49'),
(87,4,'breakage.record','inventory_item',2,NULL,'{\"item_name\":\"\",\"quantity\":1,\"description\":\"Fell during prep\",\"staff_id\":5,\"recorded_by\":4}','2026-11-15 11:27:49'),
(88,4,'login','user',4,NULL,NULL,'2026-11-18 01:12:22'),
(89,4,'login','user',4,NULL,NULL,'2026-11-18 01:27:57'),
(90,4,'logout','user',4,NULL,NULL,'2026-11-18 03:04:57'),
(91,4,'login','user',4,NULL,NULL,'2026-11-18 03:05:05'),
(92,4,'login','user',4,NULL,NULL,'2026-11-18 04:56:29'),
(93,4,'logout','user',4,NULL,NULL,'2026-11-18 04:56:59'),
(94,5,'login','user',5,NULL,NULL,'2026-11-18 04:57:05'),
(95,4,'login','user',4,NULL,NULL,'2026-11-18 05:00:00'),
(96,4,'logout','user',4,NULL,NULL,'2026-11-18 05:00:06'),
(97,5,'login','user',5,NULL,NULL,'2026-11-18 05:00:13'),
(98,4,'login','user',4,NULL,NULL,'2026-11-18 05:07:15'),
(99,5,'login','user',5,NULL,NULL,'2026-11-18 07:20:36'),
(100,5,'login','user',5,NULL,NULL,'2026-11-18 09:40:52'),
(101,5,'login','user',5,NULL,NULL,'2026-11-18 10:26:45'),
(102,5,'logout','user',5,NULL,NULL,'2026-11-18 10:27:36'),
(103,4,'login','user',4,NULL,NULL,'2026-11-18 10:27:43'),
(104,5,'login','user',5,NULL,NULL,'2026-11-18 10:28:02'),
(105,5,'login','user',5,NULL,NULL,'2026-11-18 10:52:35'),
(106,5,'logout','user',5,NULL,NULL,'2026-11-18 10:59:22'),
(107,5,'login','user',5,NULL,NULL,'2026-11-18 10:59:27'),
(108,5,'login','user',5,NULL,NULL,'2026-11-18 11:00:26'),
(109,5,'login','user',5,NULL,NULL,'2026-11-18 13:23:47'),
(110,5,'login','user',5,NULL,NULL,'2026-11-18 13:25:32'),
(111,4,'login','user',4,NULL,NULL,'2026-11-18 16:11:34'),
(112,4,'order.create','order',14,NULL,'{\"number\":\"ORD-20261119-0014\",\"type\":\"Dine-in\",\"total\":90,\"user_id\":4}','2026-11-18 16:11:34'),
(113,4,'order.pay','order',14,NULL,'{\"method\":\"cash\",\"amount\":90,\"receipt_number\":\"RCP-20261119-00014\",\"processed_by\":4}','2026-11-18 16:11:34'),
(114,4,'cashflow.create','cashflow',1,NULL,'{\"transaction_type\":\"BEGINNING CASH\",\"amount\":500,\"created_by\":4}','2026-11-18 16:11:35'),
(115,4,'order.create','order',15,NULL,'{\"number\":\"ORD-20261119-0015\",\"type\":\"Takeout\",\"total\":45,\"user_id\":4}','2026-11-18 16:11:35'),
(116,4,'order.pay','order',15,NULL,'{\"method\":\"e_wallet\",\"amount\":45,\"receipt_number\":\"RCP-20261119-00015\",\"processed_by\":4}','2026-11-18 16:11:35'),
(117,5,'login','user',5,NULL,NULL,'2026-11-18 16:11:35'),
(118,5,'cashflow.create','cashflow',2,NULL,'{\"transaction_type\":\"PETTY CASH\",\"amount\":100,\"created_by\":5}','2026-11-18 16:11:35'),
(119,4,'login','user',4,NULL,NULL,'2026-11-18 16:20:44'),
(120,4,'order.create','order',16,NULL,'{\"number\":\"ORD-20261119-0016\",\"type\":\"Dine-in\",\"total\":90,\"user_id\":4}','2026-11-18 16:20:44'),
(121,4,'order.pay','order',16,NULL,'{\"method\":\"cash\",\"amount\":90,\"receipt_number\":\"RCP-20261119-00016\",\"processed_by\":4}','2026-11-18 16:20:44'),
(122,4,'cashflow.create','cashflow',3,NULL,'{\"transaction_type\":\"BEGINNING CASH\",\"amount\":500,\"created_by\":4}','2026-11-18 16:20:44'),
(123,4,'order.create','order',17,NULL,'{\"number\":\"ORD-20261119-0017\",\"type\":\"Takeout\",\"total\":45,\"user_id\":4}','2026-11-18 16:20:44'),
(124,4,'order.pay','order',17,NULL,'{\"method\":\"e_wallet\",\"amount\":45,\"receipt_number\":\"RCP-20261119-00017\",\"processed_by\":4}','2026-11-18 16:20:44'),
(125,5,'login','user',5,NULL,NULL,'2026-11-18 16:20:44'),
(126,5,'cashflow.create','cashflow',4,NULL,'{\"transaction_type\":\"PETTY CASH\",\"amount\":100,\"created_by\":5}','2026-11-18 16:20:44'),
(127,4,'login','user',4,NULL,NULL,'2026-11-18 22:51:19'),
(128,4,'order.create','order',18,NULL,'{\"number\":\"ORD-20261119-0018\",\"type\":\"Takeout\",\"total\":90,\"user_id\":4}','2026-11-18 22:51:19'),
(129,4,'order.pay','order',18,NULL,'{\"method\":\"cash\",\"amount\":90,\"payment_id\":5,\"receipt_number\":\"RCP-20261119-00018\",\"processed_by\":4}','2026-11-18 22:51:19'),
(130,4,'order.create','order',19,NULL,'{\"number\":\"ORD-20261119-0019\",\"type\":\"Takeout\",\"total\":45,\"user_id\":4}','2026-11-18 22:51:19'),
(131,4,'order.cancelled','order',19,NULL,'{\"new_status\":\"cancelled\",\"changed_by\":4}','2026-11-18 22:51:19'),
(132,5,'login','user',5,NULL,NULL,'2026-11-18 22:59:24'),
(133,5,'cashflow.create','cashflow',5,NULL,'{\"transaction_type\":\"OTHER\",\"amount\":123123,\"created_by\":5}','2026-11-18 22:59:39'),
(134,5,'cashflow.create','cashflow',6,NULL,'{\"transaction_type\":\"PETTY CASH\",\"amount\":1000,\"created_by\":5}','2026-11-18 22:59:45'),
(135,5,'cashflow.create','cashflow',7,NULL,'{\"transaction_type\":\"BEGINNING CASH\",\"amount\":5000,\"created_by\":5}','2026-11-18 22:59:56'),
(136,5,'order.create','order',20,NULL,'{\"number\":\"ORD-20261119-0020\",\"type\":\"Dine-in\",\"total\":2415,\"user_id\":5}','2026-11-18 23:00:10'),
(137,5,'order.pay','order',20,NULL,'{\"method\":\"cash\",\"amount\":2415,\"receipt_number\":\"RCP-20261119-00020\",\"processed_by\":5}','2026-11-18 23:00:10'),
(138,5,'order.create','order',21,NULL,'{\"number\":\"ORD-20261119-0021\",\"type\":\"Dine-in\",\"total\":1850,\"user_id\":5}','2026-11-18 23:00:35'),
(139,5,'order.pay','order',21,NULL,'{\"method\":\"card\",\"amount\":1850,\"receipt_number\":\"RCP-20261119-00021\",\"processed_by\":5}','2026-11-18 23:00:35'),
(140,5,'order.create','order',22,NULL,'{\"number\":\"ORD-20261119-0022\",\"type\":\"Dine-in\",\"total\":1050,\"user_id\":5}','2026-11-18 23:00:53'),
(141,5,'order.pay','order',22,NULL,'{\"method\":\"e_wallet\",\"amount\":1050,\"receipt_number\":\"RCP-20261119-00022\",\"processed_by\":5}','2026-11-18 23:00:53'),
(142,5,'order.create','order',23,NULL,'{\"number\":\"ORD-20261119-0023\",\"type\":\"Dine-in\",\"total\":3660,\"user_id\":5}','2026-11-18 23:01:31'),
(143,5,'order.pay','order',23,NULL,'{\"method\":\"cash\",\"amount\":3660,\"receipt_number\":\"RCP-20261119-00023\",\"processed_by\":5}','2026-11-18 23:01:31'),
(144,5,'logout','user',5,NULL,NULL,'2026-11-18 23:02:01'),
(145,4,'login','user',4,NULL,NULL,'2026-11-18 23:02:26'),
(146,4,'login','user',4,NULL,NULL,'2026-11-18 23:16:46'),
(147,4,'logout','user',4,NULL,NULL,'2026-11-18 23:17:08'),
(148,5,'login','user',5,NULL,NULL,'2026-11-18 23:17:12'),
(149,5,'cashflow.create','cashflow',8,NULL,'{\"transaction_type\":\"BEGINNING CASH\",\"amount\":5000,\"created_by\":5}','2026-11-18 23:17:39'),
(150,5,'cashflow.create','cashflow',9,NULL,'{\"transaction_type\":\"BEGINNING CASH\",\"amount\":5000,\"created_by\":5}','2026-11-18 23:17:48'),
(151,4,'login','user',4,NULL,NULL,'2026-11-18 23:33:20'),
(152,4,'login','user',4,NULL,NULL,'2026-11-19 00:34:33'),
(153,4,'login','user',4,NULL,NULL,'2026-11-19 00:46:54'),
(154,4,'login','user',4,NULL,NULL,'2026-11-19 00:57:56'),
(155,4,'logout','user',4,NULL,NULL,'2026-11-19 00:58:26'),
(156,5,'login','user',5,NULL,NULL,'2026-11-19 00:58:35'),
(157,5,'cashflow.create','cashflow',10,NULL,'{\"transaction_type\":\"BEGINNING CASH\",\"amount\":5000,\"created_by\":5}','2026-11-19 00:58:40'),
(158,5,'logout','user',5,NULL,NULL,'2026-11-19 00:58:49'),
(159,4,'login','user',4,NULL,NULL,'2026-11-19 00:58:54'),
(160,4,'login','user',4,NULL,NULL,'2026-11-19 03:15:07'),
(161,4,'menu_item.update','menu_item',95,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-19 03:15:21'),
(162,4,'menu_item.update','menu_item',95,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-19 03:15:23'),
(163,4,'logout','user',4,NULL,NULL,'2026-11-19 03:15:28'),
(164,5,'login','user',5,NULL,NULL,'2026-11-19 03:15:32'),
(165,5,'cashflow.create','cashflow',11,NULL,'{\"transaction_type\":\"BEGINNING CASH\",\"amount\":5000,\"created_by\":5}','2026-11-19 03:15:36'),
(166,5,'order.create','order',24,NULL,'{\"number\":\"ORD-20261119-0024\",\"type\":\"Dine-in\",\"total\":375,\"user_id\":5}','2026-11-19 03:15:50'),
(167,5,'order.pay','order',24,NULL,'{\"method\":\"cash\",\"amount\":375,\"receipt_number\":\"RCP-20261119-00024\",\"processed_by\":5}','2026-11-19 03:15:50'),
(168,5,'cashflow.create','cashflow',12,NULL,'{\"transaction_type\":\"PETTY CASH\",\"amount\":500,\"created_by\":5}','2026-11-19 03:17:18'),
(169,5,'cashflow.create','cashflow',13,NULL,'{\"transaction_type\":\"OTHER\",\"amount\":70123,\"created_by\":5}','2026-11-19 03:17:28'),
(170,5,'logout','user',5,NULL,NULL,'2026-11-19 03:20:47'),
(171,4,'login','user',4,NULL,NULL,'2026-11-19 03:20:52'),
(172,4,'logout','user',4,NULL,NULL,'2026-11-19 03:22:44'),
(173,5,'login','user',5,NULL,NULL,'2026-11-19 03:22:51'),
(174,5,'cashflow.create','cashflow',14,NULL,'{\"transaction_type\":\"OTHER\",\"amount\":140246,\"created_by\":5}','2026-11-19 03:23:48'),
(175,4,'login','user',4,NULL,NULL,'2026-11-19 06:15:15'),
(176,4,'logout','user',4,NULL,NULL,'2026-11-19 06:16:20'),
(177,5,'login','user',5,NULL,NULL,'2026-11-19 06:16:25'),
(178,5,'login','user',5,NULL,NULL,'2026-11-19 06:17:45'),
(179,5,'cashflow.create','cashflow',15,NULL,'{\"transaction_type\":\"BEGINNING CASH\",\"amount\":5000,\"created_by\":5}','2026-11-19 06:17:48'),
(180,5,'order.create','order',25,NULL,'{\"number\":\"ORD-20261119-0025\",\"type\":\"Dine-in\",\"total\":22000,\"user_id\":5}','2026-11-19 06:18:41'),
(181,5,'order.pay','order',25,NULL,'{\"method\":\"cash\",\"amount\":22000,\"receipt_number\":\"RCP-20261119-00025\",\"processed_by\":5}','2026-11-19 06:18:41'),
(182,5,'cashflow.create','cashflow',16,NULL,'{\"transaction_type\":\"PETTY CASH\",\"amount\":6000,\"created_by\":5}','2026-11-19 06:20:01'),
(183,5,'cashflow.create','cashflow',17,NULL,'{\"transaction_type\":\"OTHER\",\"amount\":258492,\"created_by\":5}','2026-11-19 06:21:06'),
(184,5,'cashflow.create','cashflow',18,NULL,'{\"transaction_type\":\"WITHDRAWAL\",\"amount\":2000,\"created_by\":5}','2026-11-19 06:24:05'),
(185,5,'cashflow.create','cashflow',19,NULL,'{\"transaction_type\":\"BEGINNING CASH\",\"amount\":5000,\"created_by\":5}','2026-11-19 06:25:33'),
(186,5,'cashflow.create','cashflow',20,NULL,'{\"transaction_type\":\"BEGINNING CASH\",\"amount\":5000,\"created_by\":5}','2026-11-19 06:25:42'),
(187,5,'logout','user',5,NULL,NULL,'2026-11-19 06:29:16'),
(188,4,'login','user',4,NULL,NULL,'2026-11-19 06:29:21'),
(189,4,'logout','user',4,NULL,NULL,'2026-11-19 06:29:53'),
(190,5,'login','user',5,NULL,NULL,'2026-11-19 06:29:57'),
(191,5,'logout','user',5,NULL,NULL,'2026-11-19 06:32:06'),
(192,4,'login','user',4,NULL,NULL,'2026-11-19 06:32:10'),
(193,4,'logout','user',4,NULL,NULL,'2026-11-19 06:34:52'),
(194,5,'login','user',5,NULL,NULL,'2026-11-19 06:34:58'),
(195,5,'cashflow.create','cashflow',21,NULL,'{\"transaction_type\":\"BEGINNING CASH\",\"amount\":5000,\"created_by\":5}','2026-11-19 06:35:02'),
(196,5,'login','user',5,NULL,NULL,'2026-11-19 09:14:04'),
(197,5,'order.create','order',26,NULL,'{\"number\":\"ORD-20261119-0026\",\"type\":\"Dine-in\",\"total\":22000,\"user_id\":5}','2026-11-19 09:16:00'),
(198,5,'order.pay','order',26,NULL,'{\"method\":\"cash\",\"amount\":22000,\"receipt_number\":\"RCP-20261119-00026\",\"processed_by\":5}','2026-11-19 09:16:00'),
(199,5,'cashflow.create','cashflow',22,NULL,'{\"transaction_type\":\"EXPENSES\",\"amount\":100,\"created_by\":5}','2026-11-19 09:16:26'),
(200,5,'cashflow.create','cashflow',23,NULL,'{\"transaction_type\":\"PETTY CASH\",\"amount\":49134,\"created_by\":5}','2026-11-19 09:16:51'),
(201,5,'cashflow.create','cashflow',24,NULL,'{\"transaction_type\":\"PETTY CASH\",\"amount\":442000,\"created_by\":5}','2026-11-19 09:17:00'),
(202,5,'cashflow.create','cashflow',25,NULL,'{\"transaction_type\":\"PETTY CASH\",\"amount\":1,\"created_by\":5}','2026-11-19 09:17:10'),
(203,5,'cashflow.create','cashflow',26,NULL,'{\"transaction_type\":\"OTHER\",\"amount\":1,\"created_by\":5}','2026-11-19 09:17:14'),
(204,5,'cashflow.create','cashflow',27,NULL,'{\"transaction_type\":\"OTHER\",\"amount\":1,\"created_by\":5}','2026-11-19 09:17:40'),
(205,5,'login','user',5,NULL,NULL,'2026-11-19 11:57:49'),
(206,5,'shift.open','cashier_shift',2,NULL,'{\"opening_cash\":5000,\"user_id\":5}','2026-11-19 11:58:30'),
(207,5,'cashflow.create','cashflow',28,NULL,'{\"transaction_type\":\"BEGINNING CASH\",\"amount\":5000,\"created_by\":5}','2026-11-19 11:58:30'),
(208,5,'table.update','dining_table',9,NULL,'{\"updated_fields\":[\"status\"],\"updated_by\":5}','2026-11-19 11:58:33'),
(209,5,'table.update','dining_table',8,NULL,'{\"updated_fields\":[\"status\"],\"updated_by\":5}','2026-11-19 11:58:36'),
(210,5,'table.update','dining_table',7,NULL,'{\"updated_fields\":[\"status\"],\"updated_by\":5}','2026-11-19 11:58:38'),
(211,5,'order.create','order',27,NULL,'{\"number\":\"ORD-20261119-0027\",\"type\":\"Dine-in\",\"total\":4400,\"user_id\":5}','2026-11-19 11:59:02'),
(212,5,'order.pay','order',27,NULL,'{\"method\":\"cash\",\"amount\":4400,\"receipt_number\":\"RCP-20261119-00027\",\"processed_by\":5}','2026-11-19 11:59:02'),
(213,5,'table.update','dining_table',28,NULL,'{\"updated_fields\":[\"status\"],\"updated_by\":5}','2026-11-19 11:59:02'),
(214,5,'table.update','dining_table',28,NULL,'{\"updated_fields\":[\"status\"],\"updated_by\":5}','2026-11-19 11:59:05'),
(215,5,'cashflow.create','cashflow',29,NULL,'{\"transaction_type\":\"PETTY CASH\",\"amount\":1000,\"created_by\":5}','2026-11-19 12:00:10'),
(216,5,'cashflow.create','cashflow',30,NULL,'{\"transaction_type\":\"PETTY CASH\",\"amount\":1000,\"created_by\":5}','2026-11-19 12:00:26'),
(217,5,'cashflow.create','cashflow',31,NULL,'{\"transaction_type\":\"PETTY CASH\",\"amount\":33601,\"created_by\":5}','2026-11-19 12:00:41'),
(218,5,'cashflow.create','cashflow',32,NULL,'{\"transaction_type\":\"PETTY CASH\",\"amount\":2000,\"created_by\":5}','2026-11-19 12:00:45'),
(219,5,'shift.close','cashier_shift',2,NULL,'{\"expected_cash\":2000,\"actual_cash\":2000,\"variance\":0,\"user_id\":5}','2026-11-19 12:01:00'),
(220,5,'cashflow.create','cashflow',33,NULL,'{\"transaction_type\":\"OTHER\",\"amount\":2000,\"created_by\":5}','2026-11-19 12:01:00'),
(221,5,'shift.open','cashier_shift',3,NULL,'{\"opening_cash\":0,\"user_id\":5}','2026-11-19 12:01:26'),
(222,5,'logout','user',5,NULL,NULL,'2026-11-19 12:12:35'),
(223,4,'login','user',4,NULL,NULL,'2026-11-19 12:12:40'),
(224,4,'login','user',4,NULL,NULL,'2026-11-19 23:44:56'),
(225,4,'logout','user',4,NULL,NULL,'2026-11-19 23:47:22'),
(226,5,'login','user',5,NULL,NULL,'2026-11-19 23:47:26'),
(227,5,'order.create','order',28,NULL,'{\"number\":\"ORD-20261120-0028\",\"type\":\"Dine-in\",\"total\":1095,\"user_id\":5}','2026-11-19 23:50:01'),
(228,5,'order.pay','order',28,NULL,'{\"method\":\"cash\",\"amount\":1095,\"receipt_number\":\"RCP-20261120-00028\",\"processed_by\":5}','2026-11-19 23:50:01'),
(229,5,'table.update','dining_table',8,NULL,'{\"updated_fields\":[\"status\"],\"updated_by\":5}','2026-11-19 23:50:01'),
(230,5,'table.update','dining_table',8,NULL,'{\"updated_fields\":[\"status\"],\"updated_by\":5}','2026-11-19 23:50:04'),
(231,5,'table.update','dining_table',8,NULL,'{\"updated_fields\":[\"status\"],\"updated_by\":5}','2026-11-19 23:50:07'),
(232,5,'cashflow.create','cashflow',34,NULL,'{\"transaction_type\":\"PETTY CASH\",\"amount\":58755,\"created_by\":5}','2026-11-19 23:52:02'),
(233,5,'cashflow.create','cashflow',35,NULL,'{\"transaction_type\":\"PETTY CASH\",\"amount\":10000,\"created_by\":5}','2026-11-19 23:52:07'),
(234,5,'shift.close','cashier_shift',3,NULL,'{\"expected_cash\":10000,\"actual_cash\":10000,\"variance\":0,\"user_id\":5}','2026-11-19 23:52:12'),
(235,5,'cashflow.create','cashflow',36,NULL,'{\"transaction_type\":\"OTHER\",\"amount\":10000,\"created_by\":5}','2026-11-19 23:52:12'),
(236,4,'login','user',4,NULL,NULL,'2026-11-20 10:39:36'),
(237,4,'login','user',4,NULL,NULL,'2026-11-20 11:10:56'),
(238,4,'login','user',4,NULL,NULL,'2026-11-20 12:18:24'),
(239,4,'logout','user',4,NULL,NULL,'2026-11-20 12:18:47'),
(240,5,'login','user',5,NULL,NULL,'2026-11-20 12:18:51'),
(241,5,'shift.open','cashier_shift',4,NULL,'{\"opening_cash\":5000,\"user_id\":5}','2026-11-20 12:18:54'),
(242,5,'cashflow.create','cashflow',37,NULL,'{\"transaction_type\":\"BEGINNING CASH\",\"amount\":5000,\"created_by\":5}','2026-11-20 12:18:54'),
(243,5,'login','user',5,NULL,NULL,'2026-11-20 12:18:58'),
(244,5,'login','user',5,NULL,NULL,'2026-11-20 12:20:45'),
(245,5,'login','user',5,NULL,NULL,'2026-11-20 12:36:50'),
(246,4,'login','user',4,NULL,NULL,'2026-11-20 12:38:30'),
(247,4,'login','user',4,NULL,NULL,'2026-11-20 12:48:24'),
(248,4,'login','user',4,NULL,NULL,'2026-11-20 12:49:30'),
(249,4,'login','user',4,NULL,NULL,'2026-11-22 22:31:29'),
(250,5,'login','user',5,NULL,NULL,'2026-11-22 22:32:07'),
(251,5,'shift.close','cashier_shift',4,NULL,'{\"expected_cash\":5000,\"actual_cash\":5000,\"variance\":0,\"user_id\":5}','2026-11-22 22:32:08'),
(252,5,'shift.open','cashier_shift',5,NULL,'{\"opening_cash\":5000,\"user_id\":5}','2026-11-22 22:32:09'),
(253,5,'cashflow.create','cashflow',38,NULL,'{\"transaction_type\":\"BEGINNING CASH\",\"amount\":5000,\"created_by\":5}','2026-11-22 22:32:09'),
(254,4,'login','user',4,NULL,NULL,'2026-11-22 22:47:24'),
(255,4,'login','user',4,NULL,NULL,'2026-11-22 23:42:29'),
(256,4,'login','user',4,NULL,NULL,'2026-11-22 23:53:41'),
(257,4,'login','user',4,NULL,NULL,'2026-11-22 23:55:08'),
(258,5,'login','user',5,NULL,NULL,'2026-11-22 23:55:14'),
(259,5,'login','user',5,NULL,NULL,'2026-11-22 23:55:20'),
(260,4,'login','user',4,NULL,NULL,'2026-11-22 23:56:56'),
(261,4,'login','user',4,NULL,NULL,'2026-11-22 23:58:28'),
(262,4,'login','user',4,NULL,NULL,'2026-11-23 00:20:46'),
(263,4,'login','user',4,NULL,NULL,'2026-11-23 00:24:25'),
(264,4,'logout','user',4,NULL,NULL,'2026-11-23 00:25:08'),
(265,5,'login','user',5,NULL,NULL,'2026-11-23 00:25:12'),
(266,5,'shift.close','cashier_shift',5,NULL,'{\"expected_cash\":5000,\"actual_cash\":5000,\"variance\":0,\"user_id\":5}','2026-11-23 00:26:11'),
(267,5,'cashflow.create','cashflow',39,NULL,'{\"transaction_type\":\"OTHER\",\"amount\":5000,\"created_by\":5}','2026-11-23 00:26:11'),
(268,5,'logout','user',5,NULL,NULL,'2026-11-23 00:26:15'),
(269,4,'login','user',4,NULL,NULL,'2026-11-23 00:26:21'),
(270,4,'login','user',4,NULL,NULL,'2026-11-23 00:36:26'),
(271,4,'delivery.create','inventory_item',1,NULL,'{\"delivery_id\":1,\"status\":\"New Menu\",\"transfer_in\":0,\"rejects\":0,\"recorded_by\":4}','2026-11-23 00:38:48'),
(272,4,'delivery.create','inventory_item',1,NULL,'{\"delivery_id\":2,\"status\":\"New Menu\",\"transfer_in\":0,\"rejects\":0,\"recorded_by\":4}','2026-11-23 00:40:38'),
(273,4,'shift.open','cashier_shift',6,NULL,'{\"opening_cash\":5000,\"user_id\":4}','2026-11-23 00:52:31'),
(274,4,'cashflow.create','cashflow',40,NULL,'{\"transaction_type\":\"BEGINNING CASH\",\"amount\":5000,\"created_by\":4}','2026-11-23 00:52:31'),
(275,4,'order.create','order',29,NULL,'{\"number\":\"ORD-20261123-0029\",\"type\":\"Dine-in\",\"total\":215,\"user_id\":4}','2026-11-23 00:52:45'),
(276,4,'order.pay','order',29,NULL,'{\"method\":\"cash\",\"amount\":215,\"receipt_number\":\"RCP-20261123-00029\",\"processed_by\":4}','2026-11-23 00:52:45'),
(277,4,'table.update','dining_table',23,NULL,'{\"updated_fields\":[\"status\"],\"updated_by\":4}','2026-11-23 00:52:45'),
(278,4,'table.update','dining_table',23,NULL,'{\"updated_fields\":[\"status\"],\"updated_by\":4}','2026-11-23 00:59:54'),
(279,4,'login','user',4,NULL,NULL,'2026-11-23 01:15:49'),
(280,4,'login','user',4,NULL,NULL,'2026-11-23 02:01:09'),
(281,4,'order.create','order',30,NULL,'{\"number\":\"ORD-20261123-0030\",\"type\":\"Dine-in\",\"total\":13500,\"user_id\":4}','2026-11-23 02:08:55'),
(282,4,'order.pay','order',30,NULL,'{\"method\":\"cash\",\"amount\":13500,\"receipt_number\":\"RCP-20261123-00030\",\"processed_by\":4}','2026-11-23 02:08:55'),
(283,4,'table.update','dining_table',7,NULL,'{\"updated_fields\":[\"status\"],\"updated_by\":4}','2026-11-23 02:08:55'),
(284,4,'menu_item.update','menu_item',117,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 02:10:43'),
(285,4,'menu_item.update','menu_item',88,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 02:10:44'),
(286,4,'menu_item.update','menu_item',85,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 02:10:45'),
(287,4,'menu_item.update','menu_item',88,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 02:12:16'),
(288,4,'menu_item.update','menu_item',88,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 02:12:40'),
(289,4,'order.create','order',31,NULL,'{\"number\":\"ORD-20261123-0031\",\"type\":\"Dine-in\",\"total\":1050,\"user_id\":4}','2026-11-23 02:17:01'),
(290,4,'shift.close','cashier_shift',6,NULL,'{\"expected_cash\":13715,\"actual_cash\":13715,\"variance\":0,\"user_id\":4}','2026-11-23 02:24:36'),
(291,4,'cashflow.create','cashflow',41,NULL,'{\"transaction_type\":\"OTHER\",\"amount\":13715,\"created_by\":4}','2026-11-23 02:24:36'),
(292,4,'shift.reset','cashier_shift',0,NULL,'{\"reset_by\":4,\"scope\":\"today\"}','2026-11-23 02:25:27'),
(293,4,'shift.open','cashier_shift',7,NULL,'{\"opening_cash\":5000,\"user_id\":4}','2026-11-23 02:25:37'),
(294,4,'cashflow.create','cashflow',42,NULL,'{\"transaction_type\":\"BEGINNING CASH\",\"amount\":5000,\"created_by\":4}','2026-11-23 02:25:37'),
(295,4,'shift.reset','cashier_shift',0,NULL,'{\"reset_by\":4,\"scope\":\"today\"}','2026-11-23 02:25:40'),
(296,4,'shift.open','cashier_shift',8,NULL,'{\"opening_cash\":5000,\"user_id\":4}','2026-11-23 02:26:22'),
(297,4,'cashflow.create','cashflow',43,NULL,'{\"transaction_type\":\"BEGINNING CASH\",\"amount\":5000,\"created_by\":4}','2026-11-23 02:26:22'),
(298,4,'table.update','dining_table',8,NULL,'{\"updated_fields\":[\"status\"],\"updated_by\":4}','2026-11-23 02:26:26'),
(299,4,'table.update','dining_table',7,NULL,'{\"updated_fields\":[\"status\"],\"updated_by\":4}','2026-11-23 02:26:28'),
(300,4,'menu_item.update','menu_item',88,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 02:26:36'),
(301,4,'order.create','order',32,NULL,'{\"number\":\"ORD-20261123-0032\",\"type\":\"Dine-in\",\"total\":4195,\"user_id\":4}','2026-11-23 02:30:23'),
(302,4,'order.create','order',33,NULL,'{\"number\":\"ORD-20261123-0033\",\"type\":\"Dine-in\",\"total\":860,\"user_id\":4}','2026-11-23 02:30:41'),
(303,4,'order.pay','order',33,NULL,'{\"method\":\"cash\",\"amount\":860,\"receipt_number\":\"RCP-20261123-00033\",\"processed_by\":4}','2026-11-23 02:30:41'),
(304,4,'table.update','dining_table',7,NULL,'{\"updated_fields\":[\"status\"],\"updated_by\":4}','2026-11-23 02:30:41'),
(305,4,'order.create','order',34,NULL,'{\"number\":\"ORD-20261123-0034\",\"type\":\"Dine-in\",\"total\":645,\"user_id\":4}','2026-11-23 02:36:11'),
(306,4,'order.pay','order',34,NULL,'{\"method\":\"cash\",\"amount\":645,\"receipt_number\":\"RCP-20261123-00034\",\"processed_by\":4}','2026-11-23 02:36:11'),
(307,4,'table.update','dining_table',8,NULL,'{\"updated_fields\":[\"status\"],\"updated_by\":4}','2026-11-23 02:36:11'),
(308,4,'login','user',4,NULL,NULL,'2026-11-23 02:47:23'),
(309,4,'login','user',4,NULL,NULL,'2026-11-23 08:22:11'),
(310,4,'logout','user',4,NULL,NULL,'2026-11-23 08:23:15'),
(311,5,'login','user',5,NULL,NULL,'2026-11-23 08:23:24'),
(312,5,'shift.open','cashier_shift',9,NULL,'{\"opening_cash\":5000,\"user_id\":5}','2026-11-23 08:23:34'),
(313,5,'cashflow.create','cashflow',44,NULL,'{\"transaction_type\":\"BEGINNING CASH\",\"amount\":5000,\"created_by\":5}','2026-11-23 08:23:34'),
(314,5,'shift.close','cashier_shift',9,NULL,'{\"expected_cash\":1505,\"actual_cash\":1505,\"variance\":0,\"user_id\":5}','2026-11-23 08:24:48'),
(315,5,'cashflow.create','cashflow',45,NULL,'{\"transaction_type\":\"OTHER\",\"amount\":1505,\"created_by\":5}','2026-11-23 08:24:48'),
(316,5,'logout','user',5,NULL,NULL,'2026-11-23 08:24:51'),
(317,4,'login','user',4,NULL,NULL,'2026-11-23 08:24:58'),
(318,4,'menu_item.update','menu_item',117,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:26:32'),
(319,4,'menu_item.update','menu_item',90,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:26:35'),
(320,4,'menu_item.update','menu_item',27,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:26:37'),
(321,4,'menu_item.update','menu_item',100,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:26:38'),
(322,4,'menu_item.update','menu_item',86,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:26:39'),
(323,4,'menu_item.update','menu_item',30,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:26:42'),
(324,4,'menu_item.update','menu_item',101,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:26:43'),
(325,4,'menu_item.update','menu_item',84,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:26:44'),
(326,4,'menu_item.update','menu_item',109,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:26:44'),
(327,4,'menu_item.update','menu_item',28,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:26:44'),
(328,4,'menu_item.update','menu_item',110,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:26:45'),
(329,4,'menu_item.update','menu_item',116,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:26:45'),
(330,4,'menu_item.update','menu_item',29,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:26:45'),
(331,4,'menu_item.update','menu_item',96,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:26:45'),
(332,4,'menu_item.update','menu_item',115,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:26:46'),
(333,4,'menu_item.update','menu_item',95,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:26:46'),
(334,4,'menu_item.update','menu_item',102,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:26:47'),
(335,4,'menu_item.update','menu_item',103,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:26:48'),
(336,4,'menu_item.update','menu_item',120,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:26:49'),
(337,4,'menu_item.update','menu_item',124,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:26:49'),
(338,4,'menu_item.update','menu_item',123,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:26:53'),
(339,4,'menu_item.update','menu_item',112,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:26:54'),
(340,4,'menu_item.update','menu_item',126,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:26:55'),
(341,4,'menu_item.update','menu_item',125,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:26:56'),
(342,4,'menu_item.update','menu_item',121,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:27:13'),
(343,4,'menu_item.update','menu_item',121,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:27:19'),
(344,4,'menu_item.update','menu_item',122,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:27:26'),
(345,4,'menu_item.update','menu_item',122,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:27:28'),
(346,4,'menu_item.update','menu_item',107,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:27:29'),
(347,4,'menu_item.update','menu_item',92,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:27:30'),
(348,4,'menu_item.update','menu_item',108,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:27:32'),
(349,4,'menu_item.update','menu_item',26,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:27:32'),
(350,4,'menu_item.update','menu_item',87,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:27:32'),
(351,4,'menu_item.update','menu_item',118,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:27:32'),
(352,4,'menu_item.update','menu_item',119,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:27:32'),
(353,4,'menu_item.update','menu_item',111,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:27:44'),
(354,4,'menu_item.update','menu_item',89,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:27:45'),
(355,4,'menu_item.update','menu_item',98,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:27:45'),
(356,4,'menu_item.update','menu_item',113,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:27:45'),
(357,4,'menu_item.update','menu_item',114,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:27:46'),
(358,4,'menu_item.update','menu_item',91,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:27:46'),
(359,4,'menu_item.update','menu_item',94,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:27:48'),
(360,4,'menu_item.update','menu_item',25,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:27:48'),
(361,4,'menu_item.update','menu_item',104,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:27:49'),
(362,4,'menu_item.update','menu_item',106,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:27:50'),
(363,4,'menu_item.update','menu_item',105,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:27:51'),
(364,4,'menu_item.update','menu_item',93,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:27:51'),
(365,4,'menu_item.update','menu_item',99,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:27:51'),
(366,4,'menu_item.update','menu_item',97,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:27:52'),
(367,4,'menu_item.update','menu_item',1,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:28:14'),
(368,4,'menu_item.update','menu_item',2,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:28:14'),
(369,4,'menu_item.update','menu_item',3,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:28:15'),
(370,4,'menu_item.update','menu_item',47,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:28:15'),
(371,4,'menu_item.update','menu_item',4,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:28:16'),
(372,4,'menu_item.update','menu_item',36,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:28:18'),
(373,4,'menu_item.update','menu_item',37,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:28:18'),
(374,4,'menu_item.update','menu_item',5,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:28:19'),
(375,4,'menu_item.update','menu_item',38,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:28:21'),
(376,4,'menu_item.update','menu_item',39,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:28:21'),
(377,4,'menu_item.update','menu_item',6,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:28:23'),
(378,4,'menu_item.update','menu_item',49,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:28:24'),
(379,4,'menu_item.update','menu_item',50,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:28:26'),
(380,4,'menu_item.update','menu_item',7,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:28:27'),
(381,4,'menu_item.update','menu_item',32,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:28:27'),
(382,4,'menu_item.update','menu_item',33,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:28:28'),
(383,4,'menu_item.update','menu_item',8,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:28:28'),
(384,4,'menu_item.update','menu_item',9,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:28:28'),
(385,4,'menu_item.update','menu_item',44,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:28:29'),
(386,4,'menu_item.update','menu_item',10,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:28:29'),
(387,4,'menu_item.update','menu_item',11,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:28:29'),
(388,4,'menu_item.update','menu_item',12,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:28:29'),
(389,4,'menu_item.update','menu_item',13,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:28:31'),
(390,4,'menu_item.update','menu_item',34,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:28:32'),
(391,4,'menu_item.update','menu_item',35,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:28:32'),
(392,4,'menu_item.update','menu_item',14,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:28:33'),
(393,4,'menu_item.update','menu_item',16,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:28:35'),
(394,4,'menu_item.update','menu_item',42,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:28:35'),
(395,4,'menu_item.update','menu_item',43,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:28:36'),
(396,4,'menu_item.update','menu_item',17,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:28:36'),
(397,4,'menu_item.update','menu_item',46,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:28:36'),
(398,4,'menu_item.update','menu_item',18,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:28:36'),
(399,4,'menu_item.update','menu_item',40,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:28:37'),
(400,4,'menu_item.update','menu_item',41,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:28:38'),
(401,4,'menu_item.update','menu_item',51,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:28:43'),
(402,4,'menu_item.update','menu_item',76,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:28:44'),
(403,4,'menu_item.update','menu_item',78,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:28:44'),
(404,4,'menu_item.update','menu_item',79,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:28:44'),
(405,4,'menu_item.update','menu_item',80,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:28:44'),
(406,4,'menu_item.update','menu_item',81,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:28:45'),
(407,4,'menu_item.update','menu_item',54,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:28:47'),
(408,4,'menu_item.update','menu_item',65,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:28:47'),
(409,4,'menu_item.update','menu_item',60,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:28:47'),
(410,4,'menu_item.update','menu_item',72,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:28:48'),
(411,4,'menu_item.update','menu_item',58,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:28:48'),
(412,4,'menu_item.update','menu_item',66,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:28:48'),
(413,4,'menu_item.update','menu_item',73,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:28:49'),
(414,4,'menu_item.update','menu_item',71,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:28:49'),
(415,4,'menu_item.update','menu_item',83,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:28:49'),
(416,4,'menu_item.update','menu_item',22,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:28:50'),
(417,4,'menu_item.update','menu_item',55,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:28:50'),
(418,4,'menu_item.update','menu_item',62,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:28:51'),
(419,4,'menu_item.update','menu_item',68,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:28:51'),
(420,4,'menu_item.update','menu_item',77,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:28:52'),
(421,4,'menu_item.update','menu_item',56,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:28:52'),
(422,4,'menu_item.update','menu_item',21,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:28:52'),
(423,4,'menu_item.update','menu_item',74,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:28:52'),
(424,4,'menu_item.update','menu_item',67,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:28:54'),
(425,4,'menu_item.update','menu_item',69,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:28:54'),
(426,4,'menu_item.update','menu_item',61,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:28:54'),
(427,4,'menu_item.update','menu_item',70,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:28:55'),
(428,4,'menu_item.update','menu_item',57,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:28:55'),
(429,4,'menu_item.update','menu_item',53,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:28:58'),
(430,4,'menu_item.update','menu_item',63,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:28:58'),
(431,4,'menu_item.update','menu_item',59,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:28:59'),
(432,4,'menu_item.update','menu_item',75,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:28:59'),
(433,4,'menu_item.update','menu_item',64,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:28:59'),
(434,4,'menu_item.update','menu_item',19,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:28:59'),
(435,4,'menu_item.update','menu_item',20,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:28:59'),
(436,4,'menu_item.update','menu_item',23,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-23 08:29:01'),
(437,4,'order.create','order',35,NULL,'{\"number\":\"ORD-20261123-0035\",\"type\":\"Dine-in\",\"total\":2250,\"user_id\":4}','2026-11-23 08:34:59'),
(438,4,'order.pay','order',35,NULL,'{\"method\":\"cash\",\"amount\":2250,\"receipt_number\":\"RCP-20261123-00035\",\"processed_by\":4}','2026-11-23 08:34:59'),
(439,4,'table.update','dining_table',9,NULL,'{\"updated_fields\":[\"status\"],\"updated_by\":4}','2026-11-23 08:34:59'),
(440,5,'login','user',5,NULL,NULL,'2026-11-25 22:11:39'),
(441,5,'login','user',5,NULL,NULL,'2026-11-25 23:00:26'),
(442,5,'shift.open','cashier_shift',10,NULL,'{\"opening_cash\":5000,\"user_id\":5}','2026-11-25 23:00:28'),
(443,5,'cashflow.create','cashflow',46,NULL,'{\"transaction_type\":\"BEGINNING CASH\",\"amount\":5000,\"created_by\":5}','2026-11-25 23:00:28'),
(444,5,'table.update','dining_table',9,NULL,'{\"updated_fields\":[\"status\"],\"updated_by\":5}','2026-11-25 23:02:28'),
(445,5,'table.update','dining_table',8,NULL,'{\"updated_fields\":[\"status\"],\"updated_by\":5}','2026-11-25 23:02:29'),
(446,5,'table.update','dining_table',7,NULL,'{\"updated_fields\":[\"status\"],\"updated_by\":5}','2026-11-25 23:02:30'),
(447,5,'order.create','order',36,NULL,'{\"number\":\"ORD-20261126-0036\",\"type\":\"Dine-in\",\"total\":145,\"user_id\":5}','2026-11-25 23:03:07'),
(448,5,'order.pay','order',36,NULL,'{\"method\":\"cash\",\"amount\":145,\"receipt_number\":\"RCP-20261126-00036\",\"processed_by\":5}','2026-11-25 23:03:07'),
(449,5,'table.update','dining_table',8,NULL,'{\"updated_fields\":[\"status\"],\"updated_by\":5}','2026-11-25 23:03:07'),
(450,5,'shift.reset','cashier_shift',0,NULL,'{\"reset_by\":5,\"scope\":\"today\"}','2026-11-25 23:06:12'),
(451,5,'login','user',5,NULL,NULL,'2026-11-26 01:04:23'),
(452,5,'shift.open','cashier_shift',11,NULL,'{\"opening_cash\":5000,\"user_id\":5}','2026-11-26 01:04:27'),
(453,5,'cashflow.create','cashflow',47,NULL,'{\"transaction_type\":\"BEGINNING CASH\",\"amount\":5000,\"created_by\":5}','2026-11-26 01:04:27'),
(454,5,'shift.close','cashier_shift',11,NULL,'{\"expected_cash\":5145,\"actual_cash\":5145,\"variance\":0,\"user_id\":5}','2026-11-26 01:08:22'),
(455,5,'cashflow.create','cashflow',48,NULL,'{\"transaction_type\":\"OTHER\",\"amount\":5145,\"created_by\":5}','2026-11-26 01:08:22'),
(456,5,'logout','user',5,NULL,NULL,'2026-11-26 01:08:24'),
(457,4,'login','user',4,NULL,NULL,'2026-11-26 01:08:29'),
(458,4,'shift.open','cashier_shift',12,NULL,'{\"opening_cash\":5000,\"user_id\":4}','2026-11-26 01:14:45'),
(459,4,'cashflow.create','cashflow',49,NULL,'{\"transaction_type\":\"BEGINNING CASH\",\"amount\":5000,\"created_by\":4}','2026-11-26 01:14:45'),
(460,4,'order.update_items','order',31,NULL,'{\"new_subtotal\":1050,\"item_changes\":\"0 removed, 0 added\"}','2026-11-26 01:14:52'),
(461,4,'order.create','order',37,NULL,'{\"number\":\"ORD-20261126-0037\",\"type\":\"Dine-in\",\"total\":1050,\"user_id\":4}','2026-11-26 01:14:57'),
(462,4,'order.pay','order',37,NULL,'{\"method\":\"card\",\"amount\":1050,\"receipt_number\":\"RCP-20261126-00037\",\"processed_by\":4}','2026-11-26 01:14:57'),
(463,4,'table.update','dining_table',8,NULL,'{\"updated_fields\":[\"status\"],\"updated_by\":4}','2026-11-26 01:14:57'),
(464,4,'order.update_items','order',32,NULL,'{\"new_subtotal\":1095,\"item_changes\":\"0 removed, 0 added\"}','2026-11-26 01:15:04'),
(465,4,'order.create','order',38,NULL,'{\"number\":\"ORD-20261126-0038\",\"type\":\"Dine-in\",\"total\":1295,\"user_id\":4}','2026-11-26 01:15:45'),
(466,4,'order.pay','order',38,NULL,'{\"method\":\"cash\",\"amount\":1295,\"receipt_number\":\"RCP-20261126-00038\",\"processed_by\":4}','2026-11-26 01:15:45'),
(467,4,'table.update','dining_table',8,NULL,'{\"updated_fields\":[\"status\"],\"updated_by\":4}','2026-11-26 01:15:45'),
(468,4,'order.create','order',39,NULL,'{\"number\":\"ORD-20261126-0039\",\"type\":\"Dine-in\",\"total\":525,\"user_id\":4}','2026-11-26 01:16:34'),
(469,4,'order.pay','order',39,NULL,'{\"method\":\"cash\",\"amount\":525,\"receipt_number\":\"RCP-20261126-00039\",\"processed_by\":4}','2026-11-26 01:16:34'),
(470,4,'table.update','dining_table',9,NULL,'{\"updated_fields\":[\"status\"],\"updated_by\":4}','2026-11-26 01:16:34'),
(471,4,'order.create','order',40,NULL,'{\"number\":\"ORD-20261126-0040\",\"type\":\"Dine-in\",\"total\":875,\"user_id\":4}','2026-11-26 01:19:15'),
(472,4,'order.pay','order',40,NULL,'{\"method\":\"cash\",\"amount\":875,\"receipt_number\":\"RCP-20261126-00040\",\"processed_by\":4}','2026-11-26 01:19:15'),
(473,4,'table.update','dining_table',9,NULL,'{\"updated_fields\":[\"status\"],\"updated_by\":4}','2026-11-26 01:19:15'),
(474,4,'order.update_items','order',32,NULL,'{\"new_subtotal\":1970,\"item_changes\":\"0 removed, 1 added\"}','2026-11-26 01:22:47'),
(475,4,'order.update_items','order',32,NULL,'{\"new_subtotal\":1970,\"item_changes\":\"0 removed, 0 added\"}','2026-11-26 01:23:04'),
(476,4,'order.create','order',41,NULL,'{\"number\":\"ORD-20261126-0041\",\"type\":\"Dine-in\",\"total\":1970,\"user_id\":4}','2026-11-26 01:23:17'),
(477,4,'order.pay','order',41,NULL,'{\"method\":\"cash\",\"amount\":1970,\"receipt_number\":\"RCP-20261126-00041\",\"processed_by\":4}','2026-11-26 01:23:17'),
(478,4,'table.update','dining_table',6,NULL,'{\"updated_fields\":[\"status\"],\"updated_by\":4}','2026-11-26 01:23:17'),
(479,4,'order.create','order',42,NULL,'{\"number\":\"ORD-20261126-0042\",\"type\":\"Dine-in\",\"total\":2160,\"user_id\":4}','2026-11-26 01:24:44'),
(480,4,'order.update_items','order',42,NULL,'{\"new_subtotal\":3240,\"item_changes\":\"0 removed, 1 added\"}','2026-11-26 01:24:58'),
(481,4,'order.create','order',43,NULL,'{\"number\":\"ORD-20261126-0043\",\"type\":\"Dine-in\",\"total\":3240,\"user_id\":4}','2026-11-26 01:25:02'),
(482,4,'order.pay','order',43,NULL,'{\"method\":\"card\",\"amount\":3240,\"receipt_number\":\"RCP-20261126-00043\",\"processed_by\":4}','2026-11-26 01:25:02'),
(483,4,'table.update','dining_table',8,NULL,'{\"updated_fields\":[\"status\"],\"updated_by\":4}','2026-11-26 01:25:02'),
(484,4,'order.create','order',44,NULL,'{\"number\":\"ORD-20261126-0044\",\"type\":\"Dine-in\",\"total\":365,\"user_id\":4}','2026-11-26 01:25:33'),
(485,4,'order.create','order',45,NULL,'{\"number\":\"ORD-20261126-0045\",\"type\":\"Dine-in\",\"total\":2800,\"user_id\":4}','2026-11-26 01:29:19'),
(486,4,'order.pay','order',45,NULL,'{\"method\":\"cash\",\"amount\":2800,\"receipt_number\":\"RCP-20261126-00045\",\"processed_by\":4}','2026-11-26 01:29:19'),
(487,4,'table.update','dining_table',8,NULL,'{\"updated_fields\":[\"status\"],\"updated_by\":4}','2026-11-26 01:29:19'),
(488,4,'login','user',4,NULL,NULL,'2026-11-26 23:42:28'),
(489,4,'logout','user',4,NULL,NULL,'2026-11-26 23:44:18'),
(490,5,'login','user',5,NULL,NULL,'2026-11-26 23:44:23'),
(491,5,'login','user',5,NULL,NULL,'2026-11-26 23:46:07'),
(492,4,'login','user',4,NULL,NULL,'2026-11-26 23:46:58'),
(493,4,'breakage.record','inventory_item',NULL,NULL,'{\"item_name\":\"something\",\"quantity\":1,\"description\":\"Breakage recorded\",\"staff_id\":null,\"recorded_by\":4}','2026-11-26 23:48:50'),
(494,4,'login','user',4,NULL,NULL,'2026-11-27 00:04:03'),
(495,4,'login','user',4,NULL,NULL,'2026-11-27 00:45:24'),
(496,4,'login','user',4,NULL,NULL,'2026-11-27 01:25:01'),
(497,4,'delivery.create','inventory_item',1,NULL,'{\"delivery_id\":3,\"status\":\"New Menu\",\"transfer_in\":0,\"rejects\":0,\"recorded_by\":4}','2026-11-27 01:25:32'),
(498,4,'order.create','order',46,NULL,'{\"number\":\"ORD-20261127-0046\",\"type\":\"Dine-in\",\"total\":1575,\"user_id\":4}','2026-11-27 01:30:30'),
(499,4,'order.pay','order',46,NULL,'{\"method\":\"cash\",\"amount\":1575,\"receipt_number\":\"RCP-20261127-00046\",\"processed_by\":4}','2026-11-27 01:30:30'),
(500,4,'table.update','dining_table',8,NULL,'{\"updated_fields\":[\"status\"],\"updated_by\":4}','2026-11-27 01:30:30'),
(501,4,'delivery.create','inventory_item',1,NULL,'{\"delivery_id\":4,\"status\":\"New Menu\",\"transfer_in\":0,\"rejects\":0,\"recorded_by\":4}','2026-11-27 01:37:00'),
(502,4,'login','user',4,NULL,NULL,'2026-11-27 01:54:39'),
(503,4,'login','user',4,NULL,NULL,'2026-11-27 23:05:39'),
(504,4,'delivery.create','inventory_item',1,NULL,'{\"delivery_id\":5,\"status\":\"New Menu\",\"transfer_in\":0,\"rejects\":0,\"recorded_by\":4}','2026-11-27 23:06:41'),
(505,4,'login','user',4,NULL,NULL,'2026-11-27 23:18:45'),
(506,4,'login','user',4,NULL,NULL,'2026-11-28 00:03:15'),
(507,4,'delivery.create','inventory_item',27,NULL,'{\"delivery_id\":6,\"status\":\"Not Delivered\",\"transfer_in\":5,\"rejects\":0,\"recorded_by\":4}','2026-11-28 00:04:02'),
(508,4,'delivery.create','inventory_item',1,NULL,'{\"delivery_id\":7,\"status\":\"New Menu\",\"transfer_in\":0,\"rejects\":0,\"recorded_by\":4}','2026-11-28 00:05:17'),
(509,4,'login','user',4,NULL,NULL,'2026-11-30 00:22:05'),
(510,5,'login','user',5,NULL,NULL,'2026-11-30 00:22:12'),
(511,4,'login','user',4,NULL,NULL,'2026-11-30 00:23:59'),
(512,4,'delivery.create','inventory_item',65,NULL,'{\"delivery_id\":8,\"status\":\"Not Delivered\",\"transfer_in\":0,\"rejects\":0,\"recorded_by\":4}','2026-11-30 00:24:01'),
(513,4,'delivery.create','inventory_item',62,NULL,'{\"delivery_id\":9,\"status\":\"Not Delivered\",\"transfer_in\":0,\"rejects\":0,\"recorded_by\":4}','2026-11-30 00:24:01'),
(514,4,'logout','user',4,NULL,NULL,'2026-11-30 00:24:54'),
(515,4,'login','user',4,NULL,NULL,'2026-11-30 00:27:26'),
(516,4,'login','user',4,NULL,NULL,'2026-11-30 00:50:47'),
(517,4,'waste.record','inventory_item',1,NULL,'{\"quantity\":1,\"reason\":\"PREFIX_TEST\",\"unit_cost\":null,\"recorded_by\":4}','2026-11-30 00:52:19'),
(518,4,'breakage.record','inventory_item',1,NULL,'{\"item_name\":\"Agapita Bun\",\"quantity\":1,\"description\":\"PREFIX_TEST_BRK\",\"staff_id\":5,\"recorded_by\":4}','2026-11-30 01:02:46'),
(519,4,'waste.delete','waste_record',9,NULL,'{\"quantity_restored\":1,\"deleted_by\":4}','2026-11-30 02:26:42'),
(520,4,'breakage.delete','breakage_record',11,NULL,'{\"quantity_restored\":1,\"deleted_by\":4}','2026-11-30 02:27:06'),
(521,4,'waste.record','inventory_item',2,NULL,'{\"quantity\":3,\"reason\":\"E2E_FIX_TEST\",\"unit_cost\":12.5,\"recorded_by\":4}','2026-11-30 02:29:20'),
(522,4,'waste.delete','waste_record',10,NULL,'{\"quantity_restored\":3,\"deleted_by\":4}','2026-11-30 02:32:34'),
(523,4,'breakage.record','inventory_item',2,NULL,'{\"item_name\":\"Almond Croissant\",\"quantity\":2,\"description\":\"E2E_FIX_TEST_BRK\",\"staff_id\":5,\"recorded_by\":4}','2026-11-30 02:33:12'),
(524,4,'breakage.delete','breakage_record',12,NULL,'{\"quantity_restored\":2,\"deleted_by\":4}','2026-11-30 02:38:03'),
(525,4,'breakage.record','inventory_item',NULL,NULL,'{\"item_name\":\"ting\",\"quantity\":1,\"description\":\"Breakage recorded\",\"staff_id\":4,\"recorded_by\":4}','2026-11-30 02:56:23'),
(526,4,'waste.record','inventory_item',1,NULL,'{\"quantity\":1,\"reason\":\"Break\",\"unit_cost\":5,\"recorded_by\":4}','2026-11-30 02:58:04'),
(527,4,'waste.record','inventory_item',27,NULL,'{\"quantity\":1,\"reason\":\"Expired\",\"unit_cost\":99,\"recorded_by\":4}','2026-11-30 02:59:57'),
(528,4,'waste.delete','waste_record',12,NULL,'{\"quantity_restored\":1,\"deleted_by\":4}','2026-11-30 03:05:42'),
(529,4,'login','user',4,NULL,NULL,'2026-11-30 03:23:27'),
(530,4,'waste.record','inventory_item',1,NULL,'{\"quantity\":1,\"reason\":\"Custom test reason\",\"unit_cost\":0,\"recorded_by\":4}','2026-11-30 03:24:41'),
(531,4,'delivery.create','inventory_item',1,NULL,'{\"delivery_id\":10,\"status\":\"Not Delivered\",\"transfer_in\":0,\"rejects\":0,\"recorded_by\":4}','2026-11-30 03:24:59'),
(532,4,'breakage.record','inventory_item',NULL,NULL,'{\"item_name\":\"Test Glass Item\",\"quantity\":2,\"description\":\"Dropped while washing\",\"staff_id\":4,\"recorded_by\":4}','2026-11-30 03:26:01'),
(533,4,'breakage.record','inventory_item',2,NULL,'{\"item_name\":\"\",\"quantity\":3,\"description\":\"Stock deduction test\",\"staff_id\":null,\"recorded_by\":4}','2026-11-30 03:29:29'),
(534,4,'waste.delete','waste_record',13,NULL,'{\"quantity_restored\":1,\"deleted_by\":4}','2026-11-30 03:32:30'),
(535,4,'breakage.delete','breakage_record',14,NULL,'{\"quantity_restored\":2,\"deleted_by\":4}','2026-11-30 03:32:30'),
(536,4,'breakage.delete','breakage_record',15,NULL,'{\"quantity_restored\":3,\"deleted_by\":4}','2026-11-30 03:32:30'),
(537,4,'login','user',4,NULL,NULL,'2026-11-30 03:40:28'),
(538,4,'waste.record','inventory_item',2,NULL,'{\"quantity\":1,\"reason\":\"Another custom reason 123456789\",\"unit_cost\":0,\"recorded_by\":4}','2026-11-30 03:43:51'),
(539,4,'breakage.record','inventory_item',NULL,NULL,'{\"item_name\":\"Final Test Cup\",\"quantity\":1,\"description\":\"final check\",\"staff_id\":null,\"recorded_by\":4}','2026-11-30 03:45:07'),
(540,4,'waste.delete','waste_record',14,NULL,'{\"quantity_restored\":1,\"deleted_by\":4}','2026-11-30 03:45:41'),
(541,4,'breakage.delete','breakage_record',16,NULL,'{\"quantity_restored\":1,\"deleted_by\":4}','2026-11-30 03:45:42'),
(542,4,'login','user',4,NULL,NULL,'2026-11-30 03:50:25'),
(543,4,'breakage.delete','breakage_record',13,NULL,'{\"quantity_restored\":1,\"deleted_by\":4}','2026-11-30 03:54:28'),
(544,4,'login','user',4,NULL,NULL,'2026-11-30 04:20:44'),
(545,4,'waste.record','inventory_item',1,NULL,'{\"quantity\":1,\"reason\":\"Test Custom Reason\",\"unit_cost\":0,\"recorded_by\":4}','2026-11-30 04:21:10'),
(546,4,'breakage.record','inventory_item',NULL,NULL,'{\"item_name\":\"Test Glass\",\"quantity\":1,\"description\":\"Breakage recorded\",\"staff_id\":null,\"recorded_by\":4}','2026-11-30 04:21:50'),
(547,4,'breakage.record','inventory_item',NULL,NULL,'{\"item_name\":\"Test Glass 2\",\"quantity\":2,\"description\":\"Dropped while washing\",\"staff_id\":5,\"recorded_by\":4}','2026-11-30 04:22:57'),
(548,4,'waste.delete','waste_record',15,NULL,'{\"quantity_restored\":1,\"deleted_by\":4}','2026-11-30 04:23:43'),
(549,4,'breakage.delete','breakage_record',17,NULL,'{\"quantity_restored\":1,\"deleted_by\":4}','2026-11-30 04:24:32'),
(550,4,'breakage.delete','breakage_record',18,NULL,'{\"quantity_restored\":2,\"deleted_by\":4}','2026-11-30 04:24:56'),
(551,4,'breakage.record','inventory_item',NULL,NULL,'{\"item_name\":\"Glass\",\"quantity\":1,\"description\":\"Breakage recorded\",\"staff_id\":4,\"recorded_by\":4}','2026-11-30 04:30:17'),
(552,4,'waste.record','inventory_item',1,NULL,'{\"quantity\":1,\"reason\":\"Expired\",\"unit_cost\":0,\"recorded_by\":4}','2026-11-30 04:30:29'),
(553,4,'waste.delete','waste_record',16,NULL,'{\"quantity_restored\":1,\"deleted_by\":4}','2026-11-30 04:31:57'),
(554,4,'breakage.delete','breakage_record',19,NULL,'{\"quantity_restored\":1,\"deleted_by\":4}','2026-11-30 04:32:05'),
(555,4,'login','user',4,NULL,NULL,'2026-11-30 05:19:02'),
(556,4,'waste.record','inventory_item',27,NULL,'{\"quantity\":1,\"reason\":\"TEST-DELETE-FLOW\",\"unit_cost\":10,\"recorded_by\":4}','2026-11-30 05:22:33'),
(557,4,'breakage.record','inventory_item',NULL,NULL,'{\"item_name\":\"TEST-DELETE-FLOW-GLASS\",\"quantity\":1,\"description\":\"test\",\"staff_id\":null,\"recorded_by\":4}','2026-11-30 05:23:16'),
(558,4,'waste.delete','waste_record',17,NULL,'{\"quantity_restored\":1,\"deleted_by\":4}','2026-11-30 05:24:48'),
(559,4,'breakage.delete','breakage_record',20,NULL,'{\"quantity_restored\":1,\"deleted_by\":4}','2026-11-30 05:25:35'),
(560,4,'waste.record','inventory_item',1,NULL,'{\"quantity\":1,\"reason\":\"Spoiled\",\"unit_cost\":1,\"recorded_by\":4}','2026-11-30 05:30:09'),
(561,4,'waste.record','inventory_item',27,NULL,'{\"quantity\":1,\"reason\":\"Expired\",\"unit_cost\":1.4981231837891373e+23,\"recorded_by\":4}','2026-11-30 05:30:22'),
(562,4,'breakage.record','inventory_item',NULL,NULL,'{\"item_name\":\"Glass\",\"quantity\":1,\"description\":\"Breakage recorded\",\"staff_id\":4,\"recorded_by\":4}','2026-11-30 05:30:46'),
(563,4,'breakage.record','inventory_item',NULL,NULL,'{\"item_name\":\"someshi\",\"quantity\":1,\"description\":\"Breakage recorded\",\"staff_id\":4,\"recorded_by\":4}','2026-11-30 05:31:01'),
(564,4,'breakage.record','inventory_item',NULL,NULL,'{\"item_name\":\"chicken\",\"quantity\":1,\"description\":\"asdasd\",\"staff_id\":4,\"recorded_by\":4}','2026-11-30 05:32:04'),
(565,4,'logout','user',4,NULL,NULL,'2026-11-30 05:36:30'),
(566,5,'login','user',5,NULL,NULL,'2026-11-30 05:36:33'),
(567,5,'shift.open','cashier_shift',13,NULL,'{\"opening_cash\":5000,\"user_id\":5}','2026-11-30 05:36:36'),
(568,5,'cashflow.create','cashflow',50,NULL,'{\"transaction_type\":\"BEGINNING CASH\",\"amount\":5000,\"created_by\":5}','2026-11-30 05:36:36'),
(569,5,'order.create','order',47,NULL,'{\"number\":\"ORD-20261130-0047\",\"type\":\"Dine-in\",\"total\":1015,\"user_id\":5}','2026-11-30 05:37:16'),
(570,5,'order.pay','order',47,NULL,'{\"method\":\"cash\",\"amount\":1015,\"receipt_number\":\"RCP-20261130-00047\",\"processed_by\":5}','2026-11-30 05:37:16'),
(571,5,'table.update','dining_table',8,NULL,'{\"updated_fields\":[\"status\"],\"updated_by\":5}','2026-11-30 05:37:16'),
(572,5,'shift.close','cashier_shift',13,NULL,'{\"expected_cash\":6015,\"actual_cash\":6015,\"variance\":0,\"user_id\":5}','2026-11-30 05:38:32'),
(573,5,'cashflow.create','cashflow',51,NULL,'{\"transaction_type\":\"OTHER\",\"amount\":6015,\"created_by\":5}','2026-11-30 05:38:32'),
(574,5,'logout','user',5,NULL,NULL,'2026-11-30 05:38:34'),
(575,5,'login','user',5,NULL,NULL,'2026-11-30 05:38:37'),
(576,5,'cashflow.create','cashflow',52,NULL,'{\"transaction_type\":\"OTHER\",\"amount\":1,\"created_by\":5}','2026-11-30 05:40:23'),
(577,5,'cashflow.create','cashflow',53,NULL,'{\"transaction_type\":\"PETTY CASH\",\"amount\":1,\"created_by\":5}','2026-11-30 05:41:10'),
(578,5,'shift.open','cashier_shift',14,NULL,'{\"opening_cash\":5000,\"user_id\":5}','2026-11-30 05:43:46'),
(579,5,'cashflow.create','cashflow',54,NULL,'{\"transaction_type\":\"BEGINNING CASH\",\"amount\":5000,\"created_by\":5}','2026-11-30 05:43:46'),
(580,5,'order.create','order',48,NULL,'{\"number\":\"ORD-20261130-0048\",\"type\":\"Dine-in\",\"total\":460,\"user_id\":5}','2026-11-30 05:43:50'),
(581,5,'shift.close','cashier_shift',14,NULL,'{\"expected_cash\":0,\"actual_cash\":0,\"variance\":0,\"user_id\":5}','2026-11-30 05:44:20'),
(582,5,'cashflow.create','cashflow',55,NULL,'{\"transaction_type\":\"OTHER\",\"amount\":1,\"created_by\":5}','2026-11-30 05:44:20'),
(583,5,'logout','user',5,NULL,NULL,'2026-11-30 05:44:21'),
(584,4,'login','user',4,NULL,NULL,'2026-11-30 05:44:26'),
(585,4,'menu_item.update','menu_item',85,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-30 05:49:42'),
(586,4,'menu_item.update','menu_item',119,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-30 05:50:21'),
(587,4,'menu_item.update','menu_item',111,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-11-30 05:50:22'),
(588,4,'logout','user',4,NULL,NULL,'2026-11-30 05:52:42'),
(589,4,'order.create','order',49,NULL,'{\"number\":\"ORD-20261130-0049\",\"type\":\"Dine-in\",\"total\":4495,\"user_id\":4}','2026-11-30 05:54:55'),
(590,4,'order.pay','order',49,NULL,'{\"method\":\"cash\",\"amount\":4495,\"receipt_number\":\"RCP-20261130-00049\",\"processed_by\":4}','2026-11-30 05:54:55'),
(591,4,'table.update','dining_table',7,NULL,'{\"updated_fields\":[\"status\"],\"updated_by\":4}','2026-11-30 05:54:55'),
(592,4,'delivery.update','inventory_item',65,NULL,'{\"delivery_id\":8,\"old_status\":\"Not Delivered\",\"new_status\":\"Confirm\",\"updated_by\":4}','2026-11-30 05:56:16'),
(593,4,'delivery.update','inventory_item',65,NULL,'{\"delivery_id\":8,\"old_status\":\"Confirm\",\"new_status\":\"Not Delivered\",\"updated_by\":4}','2026-11-30 05:56:22'),
(594,4,'delivery.update','inventory_item',65,NULL,'{\"delivery_id\":8,\"old_status\":\"Not Delivered\",\"new_status\":\"Confirm\",\"updated_by\":4}','2026-11-30 05:56:23'),
(595,4,'delivery.update','inventory_item',65,NULL,'{\"delivery_id\":8,\"old_status\":\"Confirm\",\"new_status\":\"Not Delivered\",\"updated_by\":4}','2026-11-30 05:56:23'),
(596,4,'delivery.update','inventory_item',65,NULL,'{\"delivery_id\":8,\"old_status\":\"Not Delivered\",\"new_status\":\"Confirm\",\"updated_by\":4}','2026-11-30 05:56:38'),
(597,4,'delivery.create','inventory_item',65,NULL,'{\"delivery_id\":11,\"status\":\"Not Delivered\",\"transfer_in\":0,\"rejects\":0,\"recorded_by\":4}','2026-11-30 05:57:26'),
(598,4,'delivery.update','inventory_item',65,NULL,'{\"delivery_id\":8,\"old_status\":\"Confirm\",\"new_status\":\"Not Delivered\",\"updated_by\":4}','2026-11-30 06:09:33'),
(599,4,'delivery.update','inventory_item',65,NULL,'{\"delivery_id\":8,\"old_status\":\"Not Delivered\",\"new_status\":\"Confirm\",\"updated_by\":4}','2026-11-30 06:09:38'),
(600,4,'delivery.update','inventory_item',65,NULL,'{\"delivery_id\":8,\"old_status\":\"Confirm\",\"new_status\":\"Not Delivered\",\"updated_by\":4}','2026-11-30 06:09:38'),
(601,4,'login','user',4,NULL,NULL,'2026-11-30 06:23:58'),
(602,4,'waste.record','inventory_item',27,NULL,'{\"quantity\":1,\"reason\":\"E2E-CHECK\",\"unit_cost\":5,\"recorded_by\":4}','2026-11-30 06:24:37'),
(603,4,'waste.delete','waste_record',20,NULL,'{\"quantity_restored\":1,\"deleted_by\":4}','2026-11-30 06:25:31'),
(604,4,'shift.close','cashier_shift',12,NULL,'{\"expected_cash\":4494,\"actual_cash\":4494,\"variance\":0,\"user_id\":4}','2026-11-30 07:31:23'),
(605,4,'cashflow.create','cashflow',56,NULL,'{\"transaction_type\":\"OTHER\",\"amount\":4494,\"created_by\":4}','2026-11-30 07:31:23'),
(606,4,'delivery.update','inventory_item',65,NULL,'{\"delivery_id\":11,\"old_status\":\"Not Delivered\",\"new_status\":\"Confirm\",\"updated_by\":4}','2026-11-30 07:48:31'),
(607,4,'logout','user',4,NULL,NULL,'2026-11-30 07:56:15'),
(608,4,'login','user',4,NULL,NULL,'2026-11-30 07:56:24'),
(609,4,'login','user',4,NULL,NULL,'2026-12-01 12:43:12'),
(610,4,'logout','user',4,NULL,NULL,'2026-12-01 12:43:20'),
(611,4,'login','user',4,NULL,NULL,'2026-12-01 12:43:48'),
(612,4,'waste.delete','waste_record',19,NULL,'{\"quantity_restored\":1,\"deleted_by\":4}','2026-12-01 12:45:12'),
(613,4,'login','user',4,NULL,NULL,'2026-12-01 12:46:45'),
(614,4,'login','user',4,NULL,NULL,'2026-12-02 22:27:46'),
(615,4,'waste.delete','waste_record',11,NULL,'{\"quantity_restored\":1,\"deleted_by\":4}','2026-12-02 22:28:56'),
(616,4,'breakage.delete','breakage_record',23,NULL,'{\"quantity_restored\":1,\"deleted_by\":4}','2026-12-02 22:29:28'),
(617,4,'breakage.record','inventory_item',NULL,NULL,'{\"item_name\":\"123\",\"quantity\":1,\"description\":\"Breakage recorded\",\"staff_id\":4,\"recorded_by\":4}','2026-12-02 22:30:15'),
(618,4,'breakage.delete','breakage_record',24,NULL,'{\"quantity_restored\":1,\"deleted_by\":4}','2026-12-02 22:30:19'),
(619,4,'waste.record','inventory_item',27,NULL,'{\"quantity\":1,\"reason\":\"Spoiled\",\"unit_cost\":0,\"recorded_by\":4}','2026-12-02 23:19:10'),
(620,4,'waste.delete','waste_record',21,NULL,'{\"quantity_restored\":1,\"deleted_by\":4}','2026-12-02 23:19:15'),
(621,4,'breakage.delete','breakage_record',22,NULL,'{\"quantity_restored\":1,\"deleted_by\":4}','2026-12-02 23:19:22'),
(622,4,'waste.record','inventory_item',64,NULL,'{\"quantity\":1,\"reason\":\"Spilled\",\"unit_cost\":0,\"recorded_by\":4}','2026-12-02 23:19:33'),
(623,4,'waste.delete','waste_record',22,NULL,'{\"quantity_restored\":1,\"deleted_by\":4}','2026-12-02 23:19:38'),
(624,4,'login','user',4,NULL,NULL,'2026-12-02 23:35:42'),
(625,4,'breakage.record','inventory_item',NULL,NULL,'{\"item_name\":\"ZZZ_Test_Glass_Cup\",\"quantity\":1,\"description\":\"Breakage recorded\",\"staff_id\":null,\"recorded_by\":4}','2026-12-02 23:35:42'),
(626,4,'breakage.delete','breakage_record',25,NULL,'{\"quantity_restored\":1,\"deleted_by\":4}','2026-12-02 23:35:42'),
(627,4,'login','user',4,NULL,NULL,'2026-12-02 23:38:14'),
(628,4,'breakage.record','inventory_item',NULL,NULL,'{\"item_name\":\"ZZZ_Test_Glass_Cup\",\"quantity\":1,\"description\":\"Breakage recorded\",\"staff_id\":null,\"recorded_by\":4}','2026-12-02 23:38:14'),
(629,4,'breakage.delete','breakage_record',26,NULL,'{\"quantity_restored\":1,\"deleted_by\":4}','2026-12-02 23:38:14'),
(630,4,'login','user',4,NULL,NULL,'2026-12-02 23:41:47'),
(631,4,'waste.record','inventory_item',27,NULL,'{\"quantity\":1,\"reason\":\"Custom test reason\",\"unit_cost\":0,\"recorded_by\":4}','2026-12-02 23:41:47'),
(632,4,'waste.update','waste_record',23,NULL,'{\"quantity\":3,\"reason\":\"Updated custom reason\",\"unit_cost\":0,\"recorded_by\":4}','2026-12-02 23:41:47'),
(633,4,'waste.delete','waste_record',23,NULL,'{\"quantity_restored\":3,\"deleted_by\":4}','2026-12-02 23:41:47'),
(634,4,'breakage.record','inventory_item',NULL,NULL,'{\"item_name\":\"ZZZ_Test_Glass_Cup\",\"quantity\":1,\"description\":\"Breakage recorded\",\"staff_id\":null,\"recorded_by\":4}','2026-12-02 23:41:47'),
(635,4,'breakage.delete','breakage_record',27,NULL,'{\"quantity_restored\":1,\"deleted_by\":4}','2026-12-02 23:41:47'),
(636,4,'login','user',4,NULL,NULL,'2026-12-03 00:04:56'),
(637,4,'login','user',4,NULL,NULL,'2026-12-03 01:35:02'),
(638,4,'login','user',4,NULL,NULL,'2026-12-03 01:41:02'),
(639,4,'waste.record','inventory_item',27,NULL,'{\"quantity\":1,\"reason\":\"Test waste (script)\",\"unit_cost\":0,\"recorded_by\":4}','2026-12-03 01:41:02'),
(640,4,'waste.update','waste_record',24,NULL,'{\"quantity\":2,\"reason\":\"Updated reason (script)\",\"unit_cost\":0,\"recorded_by\":4}','2026-12-03 01:41:02'),
(641,4,'waste.delete','waste_record',24,NULL,'{\"quantity_restored\":2,\"deleted_by\":4}','2026-12-03 01:41:02'),
(642,4,'login','user',4,NULL,NULL,'2026-12-03 01:55:43'),
(643,4,'waste.record','inventory_item',27,NULL,'{\"quantity\":1,\"reason\":\"Test waste (script)\",\"unit_cost\":0,\"recorded_by\":4}','2026-12-03 01:55:43'),
(644,4,'waste.update','waste_record',25,NULL,'{\"quantity\":2,\"reason\":\"Updated reason (script)\",\"unit_cost\":0,\"recorded_by\":4}','2026-12-03 01:55:43'),
(645,4,'waste.delete','waste_record',25,NULL,'{\"quantity_restored\":2,\"deleted_by\":4}','2026-12-03 01:55:43'),
(646,4,'login','user',4,NULL,NULL,'2026-12-03 01:59:44'),
(647,4,'waste.record','inventory_item',27,NULL,'{\"quantity\":1,\"reason\":\"Spoiled\",\"unit_cost\":0,\"recorded_by\":4}','2026-12-03 02:00:01'),
(648,4,'waste.record','inventory_item',27,NULL,'{\"quantity\":1,\"reason\":\"Expired\",\"unit_cost\":0,\"recorded_by\":4}','2026-12-03 02:00:13'),
(649,4,'waste.record','inventory_item',64,NULL,'{\"quantity\":1,\"reason\":\"Spoiled\",\"unit_cost\":0,\"recorded_by\":4}','2026-12-03 02:00:24'),
(650,4,'breakage.delete','breakage_record',10,NULL,'{\"quantity_restored\":1,\"deleted_by\":4}','2026-12-03 02:01:16'),
(651,4,'delivery.create','inventory_item',30,NULL,'{\"delivery_id\":12,\"status\":\"Not Delivered\",\"transfer_in\":100,\"rejects\":0,\"recorded_by\":4}','2026-12-03 02:03:21'),
(652,4,'delivery.delete','delivery_record',12,NULL,'{\"deleted_by\":4}','2026-12-03 02:03:28'),
(653,4,'waste.update','waste_record',28,NULL,'{\"quantity\":5,\"reason\":\"Spoiled\",\"unit_cost\":0,\"recorded_by\":4}','2026-12-03 02:04:06'),
(654,4,'waste.update','waste_record',28,NULL,'{\"quantity\":5,\"reason\":\"Spoiled\",\"unit_cost\":99,\"recorded_by\":4}','2026-12-03 02:04:13'),
(655,4,'waste.update','waste_record',27,NULL,'{\"quantity\":10,\"reason\":\"Expired\",\"unit_cost\":100,\"recorded_by\":4}','2026-12-03 02:05:23'),
(656,4,'waste.update','waste_record',27,NULL,'{\"quantity\":10,\"reason\":\"Expired\",\"unit_cost\":50,\"recorded_by\":4}','2026-12-03 02:06:08'),
(657,4,'login','user',4,NULL,NULL,'2026-12-03 02:35:18'),
(658,4,'login','user',4,NULL,NULL,'2026-12-03 02:38:23'),
(659,4,'login','user',4,NULL,NULL,'2026-12-03 02:40:56'),
(660,4,'login','user',4,NULL,NULL,'2026-12-03 02:41:55'),
(661,4,'login','user',4,NULL,NULL,'2026-12-03 02:42:29'),
(662,4,'login','user',4,NULL,NULL,'2026-12-03 02:43:29'),
(663,4,'login','user',4,NULL,NULL,'2026-12-03 02:45:23'),
(664,4,'login','user',4,NULL,NULL,'2026-12-03 03:05:06'),
(665,4,'logout','user',4,NULL,NULL,'2026-12-07 01:42:42'),
(666,5,'login','user',5,NULL,NULL,'2026-12-07 01:43:46'),
(667,5,'shift.open','cashier_shift',15,NULL,'{\"opening_cash\":5000,\"user_id\":5}','2026-12-07 01:44:13'),
(668,5,'cashflow.create','cashflow',57,NULL,'{\"transaction_type\":\"BEGINNING CASH\",\"amount\":5000,\"created_by\":5}','2026-12-07 01:44:13'),
(669,5,'shift.close','cashier_shift',15,NULL,'{\"expected_cash\":5000,\"actual_cash\":5000,\"variance\":0,\"user_id\":5}','2026-12-07 01:57:57'),
(670,5,'cashflow.create','cashflow',58,NULL,'{\"transaction_type\":\"OTHER\",\"amount\":5000,\"created_by\":5}','2026-12-07 01:57:57'),
(671,5,'logout','user',5,NULL,NULL,'2026-12-07 01:58:51'),
(672,4,'login','user',4,NULL,NULL,'2026-12-07 01:59:13'),
(673,5,'login','user',5,NULL,NULL,'2026-12-07 11:29:10'),
(674,5,'shift.open','cashier_shift',16,NULL,'{\"opening_cash\":5000,\"user_id\":5}','2026-12-07 11:29:20'),
(675,5,'cashflow.create','cashflow',59,NULL,'{\"transaction_type\":\"BEGINNING CASH\",\"amount\":5000,\"created_by\":5}','2026-12-07 11:29:21'),
(676,5,'login','user',5,NULL,NULL,'2026-12-07 12:28:25'),
(677,5,'order.create','order',55,NULL,'{\"number\":\"ORD-20261207-0055\",\"type\":\"Dine-in\",\"total\":458.3,\"user_id\":5}','2026-12-07 12:28:42'),
(678,5,'order.pay','order',55,NULL,'{\"method\":\"cash\",\"amount\":458.3,\"payment_id\":34,\"receipt_number\":\"RCP-20261207-00055\",\"processed_by\":5}','2026-12-07 12:31:08'),
(679,5,'table.update','dining_table',10,NULL,'{\"updated_fields\":[\"status\"],\"updated_by\":5}','2026-12-07 12:31:08'),
(680,5,'order.create','order',56,NULL,'{\"number\":\"ORD-20261207-0056\",\"type\":\"Dine-in\",\"total\":458.3,\"user_id\":5}','2026-12-07 12:31:25'),
(681,5,'login','user',5,NULL,NULL,'2026-12-07 12:48:16'),
(682,5,'order.create','order',57,NULL,'{\"number\":\"ORD-20261207-0057\",\"type\":\"Dine-in\",\"total\":305.54,\"user_id\":5}','2026-12-07 12:49:11'),
(683,5,'order.create','order',58,NULL,'{\"number\":\"ORD-20261207-0058\",\"type\":\"Dine-in\",\"total\":152.77,\"user_id\":5}','2026-12-07 12:50:01'),
(684,4,'delivery.create','inventory_item',59,NULL,'{\"delivery_id\":13,\"status\":\"Not Delivered\",\"transfer_in\":0,\"beginning_inv\":0,\"is_beginning_inventory\":1,\"rejects\":0,\"recorded_by\":4}','2026-12-07 12:50:54'),
(685,5,'order.update_items','order',57,NULL,'{\"new_subtotal\":290,\"item_changes\":\"0 removed, 0 added\"}','2026-12-07 12:53:07'),
(686,5,'order.create','order',59,NULL,'{\"number\":\"ORD-20261207-0059\",\"type\":\"Dine-in\",\"total\":305.54,\"user_id\":5}','2026-12-07 12:58:43'),
(687,5,'order.create','order',60,NULL,'{\"number\":\"ORD-20261207-0060\",\"type\":\"Dine-in\",\"total\":769.11,\"user_id\":5}','2026-12-07 12:59:06'),
(688,5,'order.pay','order',60,NULL,'{\"method\":\"cash\",\"amount\":769.11,\"payment_id\":35,\"receipt_number\":\"RCP-20261207-00060\",\"processed_by\":5}','2026-12-07 12:59:26'),
(689,5,'order.pay','order',57,NULL,'{\"method\":\"cash\",\"amount\":290,\"payment_id\":36,\"receipt_number\":\"RCP-20261207-00057\",\"processed_by\":5}','2026-12-07 12:59:43'),
(690,5,'order.pay','order',58,NULL,'{\"method\":\"cash\",\"amount\":152.77,\"payment_id\":37,\"receipt_number\":\"RCP-20261207-00058\",\"processed_by\":5}','2026-12-07 13:05:42'),
(691,5,'table.update','dining_table',15,NULL,'{\"updated_fields\":[\"status\"],\"updated_by\":5}','2026-12-07 13:05:42'),
(692,5,'order.create','order',61,NULL,'{\"number\":\"ORD-20261207-0061\",\"type\":\"Dine-in\",\"total\":769.11,\"user_id\":5}','2026-12-07 13:07:27'),
(693,5,'order.pay','order',61,NULL,'{\"method\":\"cash\",\"amount\":769.11,\"payment_id\":38,\"receipt_number\":\"RCP-20261207-00061\",\"processed_by\":5}','2026-12-07 13:35:06'),
(694,5,'table.update','dining_table',11,NULL,'{\"updated_fields\":[\"status\"],\"updated_by\":5}','2026-12-07 13:35:06'),
(695,5,'shift.close','cashier_shift',16,NULL,'{\"expected_cash\":2439.29,\"actual_cash\":2439.29,\"variance\":0,\"user_id\":5}','2026-12-07 13:35:34'),
(696,5,'cashflow.create','cashflow',60,NULL,'{\"transaction_type\":\"OTHER\",\"amount\":2439.29,\"created_by\":5}','2026-12-07 13:35:34'),
(697,5,'logout','user',5,NULL,NULL,'2026-12-07 13:35:38'),
(698,4,'login','user',4,NULL,NULL,'2026-12-07 13:35:42'),
(699,4,'login','user',4,NULL,NULL,'2026-12-07 17:48:41'),
(700,4,'delivery.update','inventory_item',65,NULL,'{\"delivery_id\":11,\"old_status\":\"Confirm\",\"new_status\":\"Confirm\",\"is_beginning_inventory\":0,\"item_fields_updated\":[],\"updated_by\":4}','2026-12-07 17:49:43'),
(701,4,'delivery.update','inventory_item',65,NULL,'{\"delivery_id\":11,\"old_status\":\"Confirm\",\"new_status\":\"Confirm\",\"is_beginning_inventory\":0,\"item_fields_updated\":[],\"updated_by\":4}','2026-12-07 17:49:50'),
(702,4,'delivery.update','inventory_item',65,NULL,'{\"delivery_id\":11,\"old_status\":\"Confirm\",\"new_status\":\"Confirm\",\"is_beginning_inventory\":0,\"item_fields_updated\":[\"min_stock\"],\"updated_by\":4}','2026-12-07 17:50:16'),
(703,4,'delivery.update','inventory_item',65,NULL,'{\"delivery_id\":11,\"old_status\":\"Confirm\",\"new_status\":\"Confirm\",\"is_beginning_inventory\":0,\"item_fields_updated\":[\"min_stock\"],\"updated_by\":4}','2026-12-07 17:50:17'),
(704,4,'delivery.update','inventory_item',59,NULL,'{\"delivery_id\":13,\"old_status\":\"Not Delivered\",\"new_status\":\"Not Delivered\",\"is_beginning_inventory\":1,\"item_fields_updated\":[],\"updated_by\":4}','2026-12-07 17:50:23'),
(705,4,'delivery.update','inventory_item',59,NULL,'{\"delivery_id\":13,\"old_status\":\"Not Delivered\",\"new_status\":\"Not Delivered\",\"is_beginning_inventory\":1,\"item_fields_updated\":[],\"updated_by\":4}','2026-12-07 17:50:26'),
(706,4,'login','user',4,NULL,NULL,'2026-12-07 17:59:09'),
(707,4,'login','user',4,NULL,NULL,'2026-12-07 18:05:46'),
(708,4,'menu_item.update','menu_item',30,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-12-07 18:09:23'),
(709,4,'menu_item.update','menu_item',7,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-12-07 18:09:34'),
(710,4,'menu_item.update','menu_item',19,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-12-07 18:09:48'),
(711,4,'menu_item.update','menu_item',31,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-12-07 18:09:51'),
(712,4,'menu_item.update','menu_item',52,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-12-07 18:09:53'),
(713,4,'menu_item.update','menu_item',82,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-12-07 18:09:54'),
(714,4,'menu_item.update','menu_item',48,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-12-07 18:09:59'),
(715,4,'menu_item.update','menu_item',45,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-12-07 18:10:00'),
(716,4,'menu_item.update','menu_item',15,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-12-07 18:10:01'),
(717,4,'menu_item.update','menu_item',117,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-12-07 18:10:05'),
(718,4,'menu_item.update','menu_item',85,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-12-07 18:10:06'),
(719,4,'menu_item.update','menu_item',88,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-12-07 18:10:08'),
(720,4,'menu_item.update','menu_item',119,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-12-07 18:10:10'),
(721,4,'menu_item.update','menu_item',24,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-12-07 18:10:12'),
(722,4,'menu_item.update','menu_item',111,NULL,'{\"updated_fields\":[\"item_name\",\"category_id\",\"price\",\"is_active\",\"description\"],\"updated_by\":4}','2026-12-07 18:10:13'),
(723,4,'delivery.create','inventory_item',65,NULL,'{\"delivery_id\":14,\"status\":\"Not Delivered\",\"transfer_in\":5,\"beginning_inv\":10,\"is_beginning_inventory\":0,\"rejects\":0,\"recorded_by\":4}','2026-12-07 18:12:33'),
(724,4,'delivery.update','inventory_item',65,NULL,'{\"delivery_id\":14,\"old_status\":\"Not Delivered\",\"new_status\":\"Not Delivered\",\"is_beginning_inventory\":0,\"item_fields_updated\":[],\"updated_by\":4}','2026-12-07 18:12:51'),
(725,4,'delivery.update','inventory_item',65,NULL,'{\"delivery_id\":14,\"old_status\":\"Not Delivered\",\"new_status\":\"Partial\",\"is_beginning_inventory\":0,\"item_fields_updated\":[],\"updated_by\":4}','2026-12-07 18:12:54'),
(726,4,'delivery.update','inventory_item',65,NULL,'{\"delivery_id\":14,\"old_status\":\"Partial\",\"new_status\":\"New Menu\",\"is_beginning_inventory\":0,\"item_fields_updated\":[],\"updated_by\":4}','2026-12-07 18:12:54'),
(727,4,'delivery.update','inventory_item',65,NULL,'{\"delivery_id\":14,\"old_status\":\"New Menu\",\"new_status\":\"Confirm\",\"is_beginning_inventory\":0,\"item_fields_updated\":[],\"updated_by\":4}','2026-12-07 18:12:55'),
(728,4,'login','user',4,NULL,NULL,'2026-12-08 03:02:25'),
(729,4,'login','user',4,NULL,NULL,'2026-12-08 03:18:52'),
(730,4,'login','user',4,NULL,NULL,'2026-12-08 03:21:07'),
(731,4,'delivery.delete','delivery_record',14,NULL,'{\"deleted_by\":4}','2026-12-08 03:21:29');
/*!40000 ALTER TABLE `audit_logs` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `cashflow_management`
--

DROP TABLE IF EXISTS `cashflow_management`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `cashflow_management` (
  `cashflow_id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `user_id` int(10) unsigned DEFAULT NULL,
  `transaction_type` enum('BEGINNING CASH','PETTY CASH','AR','BANK DEPOSIT','EXPENSES','WITHDRAWAL','CHANGE FUND','OTHER') NOT NULL,
  `amount` decimal(12,2) NOT NULL,
  `remarks` varchar(255) DEFAULT NULL,
  `recorded_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`cashflow_id`),
  KEY `fk_cashflow_user` (`user_id`),
  CONSTRAINT `fk_cashflow_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=61 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `cashflow_management`
--

LOCK TABLES `cashflow_management` WRITE;
/*!40000 ALTER TABLE `cashflow_management` DISABLE KEYS */;
INSERT INTO `cashflow_management` VALUES
(5,5,'OTHER',123123.00,'Shift closed. Expected: ₱0, Actual: ₱123,123, Diff: +₱123,123','2026-11-18 22:59:39'),
(6,5,'PETTY CASH',1000.00,NULL,'2026-11-18 22:59:45'),
(7,5,'BEGINNING CASH',5000.00,'Opening cash for shift','2026-11-18 22:59:56'),
(8,5,'BEGINNING CASH',5000.00,'Opening cash for shift','2026-11-18 23:17:39'),
(9,5,'BEGINNING CASH',5000.00,'Opening cash for shift','2026-11-18 23:17:48'),
(10,5,'BEGINNING CASH',5000.00,'Opening cash for shift','2026-11-19 00:58:40'),
(11,5,'BEGINNING CASH',5000.00,'Opening cash for shift','2026-11-19 03:15:36'),
(12,5,'PETTY CASH',500.00,NULL,'2026-11-19 03:17:18'),
(13,5,'OTHER',70123.00,'Shift closed. Expected: ₱-70,123, Actual: ₱70,123, Diff: +₱140,246','2026-11-19 03:17:28'),
(14,5,'OTHER',140246.00,'Shift closed. Expected: ₱-140,246, Actual: ₱140,246, Diff: +₱280,492','2026-11-19 03:23:48'),
(15,5,'BEGINNING CASH',5000.00,'Opening cash for shift','2026-11-19 06:17:48'),
(16,5,'PETTY CASH',6000.00,NULL,'2026-11-19 06:20:01'),
(17,5,'OTHER',258492.00,'Shift closed. Expected: ₱-258,492, Actual: ₱258,492, Diff: +₱516,984','2026-11-19 06:21:06'),
(18,5,'WITHDRAWAL',2000.00,NULL,'2026-11-19 06:24:05'),
(19,5,'BEGINNING CASH',5000.00,'Opening cash for shift','2026-11-19 06:25:33'),
(20,5,'BEGINNING CASH',5000.00,'Opening cash for shift','2026-11-19 06:25:42'),
(21,5,'BEGINNING CASH',5000.00,'Opening cash for shift','2026-11-19 06:35:02'),
(22,5,'EXPENSES',100.00,NULL,'2026-11-19 09:16:26'),
(23,5,'PETTY CASH',49134.00,NULL,'2026-11-19 09:16:51'),
(24,5,'PETTY CASH',442000.00,NULL,'2026-11-19 09:17:00'),
(25,5,'PETTY CASH',1.00,NULL,'2026-11-19 09:17:10'),
(26,5,'OTHER',1.00,'Shift closed. Expected: ₱1, Actual: ₱1, Diff: +₱0','2026-11-19 09:17:14'),
(27,5,'OTHER',1.00,'Shift closed. Expected: ₱0, Actual: ₱0, Diff: +₱0','2026-11-19 09:17:40'),
(28,5,'BEGINNING CASH',5000.00,'Opening cash for shift','2026-11-19 11:58:30'),
(29,5,'PETTY CASH',1000.00,NULL,'2026-11-19 12:00:10'),
(30,5,'PETTY CASH',1000.00,NULL,'2026-11-19 12:00:26'),
(31,5,'PETTY CASH',33601.00,NULL,'2026-11-19 12:00:41'),
(32,5,'PETTY CASH',2000.00,NULL,'2026-11-19 12:00:45'),
(33,5,'OTHER',2000.00,'Shift closed. Expected: ₱2,000, Actual: ₱2,000, Diff: +₱0','2026-11-19 12:01:00'),
(34,5,'PETTY CASH',58755.00,NULL,'2026-11-19 23:52:02'),
(35,5,'PETTY CASH',10000.00,NULL,'2026-11-19 23:52:07'),
(36,5,'OTHER',10000.00,'Shift closed. Expected: ₱10,000, Actual: ₱10,000, Diff: +₱0','2026-11-19 23:52:12'),
(37,5,'BEGINNING CASH',5000.00,'Opening cash for shift','2026-11-20 12:18:54'),
(38,5,'BEGINNING CASH',5000.00,'Opening cash for shift','2026-11-22 22:32:09'),
(39,5,'OTHER',5000.00,'Shift closed. Expected: ₱5,000, Actual: ₱5,000, Diff: +₱0','2026-11-23 00:26:11'),
(41,4,'OTHER',13715.00,'Shift closed. Expected: ₱13,715, Actual: ₱13,715, Diff: +₱0','2026-11-23 02:24:36'),
(43,4,'BEGINNING CASH',5000.00,'Opening cash for shift','2026-11-23 02:26:22'),
(44,5,'BEGINNING CASH',5000.00,'Opening cash for shift','2026-11-23 08:23:34'),
(45,5,'OTHER',1505.00,'Shift closed. Expected: ₱1,505, Actual: ₱1,505, Diff: +₱0','2026-11-23 08:24:48'),
(47,5,'BEGINNING CASH',5000.00,'Opening cash for shift','2026-11-26 01:04:27'),
(48,5,'OTHER',5145.00,'Shift closed. Expected: ₱5,145, Actual: ₱5,145, Diff: +₱0','2026-11-26 01:08:22'),
(49,4,'BEGINNING CASH',5000.00,'Opening cash for shift','2026-11-26 01:14:45'),
(50,5,'BEGINNING CASH',5000.00,'Opening cash for shift','2026-11-30 05:36:36'),
(51,5,'OTHER',6015.00,'Shift closed. Expected: ₱6,015, Actual: ₱6,015, Diff: +₱0','2026-11-30 05:38:32'),
(52,5,'OTHER',1.00,'Shift closed. Expected: ₱0, Actual: ₱0, Diff: +₱0','2026-11-30 05:40:23'),
(53,5,'PETTY CASH',1.00,NULL,'2026-11-30 05:41:10'),
(54,5,'BEGINNING CASH',5000.00,'Opening cash for shift','2026-11-30 05:43:46'),
(55,5,'OTHER',1.00,'Shift closed. Expected: ₱0, Actual: ₱0, Diff: +₱0','2026-11-30 05:44:20'),
(56,4,'OTHER',4494.00,'Shift closed. Expected: ₱4,494, Actual: ₱4,494, Diff: +₱0','2026-11-30 07:31:23'),
(57,5,'BEGINNING CASH',5000.00,'Opening cash for shift','2026-12-07 01:44:13'),
(58,5,'OTHER',5000.00,'Shift closed. Expected: ₱5,000, Actual: ₱5,000, Diff: +₱0','2026-12-07 01:57:57'),
(59,5,'BEGINNING CASH',5000.00,'Opening cash for shift','2026-12-07 11:29:21'),
(60,5,'OTHER',2439.29,'Shift closed. Expected: ₱2,439.29, Actual: ₱2,439.29, Diff: +₱0','2026-12-07 13:35:34');
/*!40000 ALTER TABLE `cashflow_management` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Temporary table structure for view `cashier_duties_log`
--

DROP TABLE IF EXISTS `cashier_duties_log`;
/*!50001 DROP VIEW IF EXISTS `cashier_duties_log`*/;
SET @saved_cs_client     = @@character_set_client;
SET character_set_client = utf8mb4;
/*!50001 CREATE VIEW `cashier_duties_log` AS SELECT
 NULL AS `DATE`,
 NULL AS `RECEIPT_NO`,
 NULL AS `CUSTOMER`,
 NULL AS `ITEMS`,
 NULL AS `TOTAL`,
 NULL AS `PAYMENT`,
 NULL AS `CASHIER_NAME` */;
SET character_set_client = @saved_cs_client;

--
-- Table structure for table `cashier_shifts`
--

DROP TABLE IF EXISTS `cashier_shifts`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `cashier_shifts` (
  `shift_id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `user_id` int(10) unsigned DEFAULT NULL,
  `opened_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `closed_at` timestamp NULL DEFAULT NULL,
  `opening_cash` decimal(12,2) NOT NULL DEFAULT 0.00,
  `cash_sales` decimal(12,2) NOT NULL DEFAULT 0.00,
  `cash_in` decimal(12,2) NOT NULL DEFAULT 0.00,
  `cash_out` decimal(12,2) NOT NULL DEFAULT 0.00,
  `refunds` decimal(12,2) NOT NULL DEFAULT 0.00,
  `expected_cash` decimal(12,2) NOT NULL DEFAULT 0.00,
  `actual_cash` decimal(12,2) DEFAULT NULL,
  `variance` decimal(12,2) DEFAULT NULL,
  `status` enum('open','closed') NOT NULL DEFAULT 'open',
  PRIMARY KEY (`shift_id`),
  KEY `idx_shift_user` (`user_id`),
  KEY `idx_shift_status` (`status`),
  KEY `idx_shift_opened` (`opened_at`),
  KEY `idx_shift_user_status` (`user_id`,`status`)
) ENGINE=InnoDB AUTO_INCREMENT=17 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `cashier_shifts`
--

LOCK TABLES `cashier_shifts` WRITE;
/*!40000 ALTER TABLE `cashier_shifts` DISABLE KEYS */;
INSERT INTO `cashier_shifts` VALUES
(2,5,'2026-11-19 11:58:30','2026-11-19 12:01:00',5000.00,54850.00,536236.00,594086.00,0.00,2000.00,2000.00,0.00,'closed'),
(3,5,'2026-11-19 12:01:26','2026-11-19 23:52:12',0.00,1095.00,604991.00,596086.00,0.00,10000.00,10000.00,0.00,'closed'),
(4,5,'2026-11-20 12:18:54','2026-11-22 22:32:08',5000.00,0.00,0.00,0.00,0.00,5000.00,5000.00,0.00,'closed'),
(5,5,'2026-11-22 22:32:09','2026-11-23 00:26:11',5000.00,0.00,0.00,0.00,0.00,5000.00,5000.00,0.00,'closed'),
(6,4,'2026-11-23 00:52:31','2026-11-23 02:24:36',5000.00,13715.00,0.00,5000.00,0.00,13715.00,13715.00,0.00,'closed'),
(7,4,'2026-11-23 02:25:37','2026-11-23 02:25:40',5000.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,'closed'),
(8,4,'2026-11-23 02:26:22','2026-11-26 01:14:45',5000.00,0.00,0.00,0.00,0.00,0.00,NULL,NULL,'closed'),
(9,5,'2026-11-23 08:23:34','2026-11-23 08:24:48',5000.00,15220.00,0.00,18715.00,0.00,1505.00,1505.00,0.00,'closed'),
(10,5,'2026-11-25 23:00:28','2026-11-25 23:06:12',5000.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,'closed'),
(11,5,'2026-11-26 01:04:27','2026-11-26 01:08:22',5000.00,145.00,0.00,0.00,0.00,5145.00,5145.00,0.00,'closed'),
(12,4,'2026-11-26 01:14:45','2026-11-30 07:31:23',5000.00,5510.00,1.00,6017.00,0.00,4494.00,4494.00,0.00,'closed'),
(13,5,'2026-11-30 05:36:36','2026-11-30 05:38:32',5000.00,1015.00,0.00,0.00,0.00,6015.00,6015.00,0.00,'closed'),
(14,5,'2026-11-30 05:43:46','2026-11-30 05:44:20',5000.00,1015.00,1.00,6016.00,0.00,0.00,0.00,0.00,'closed'),
(15,5,'2026-12-07 01:44:13','2026-12-07 01:57:57',5000.00,0.00,0.00,0.00,0.00,5000.00,5000.00,0.00,'closed'),
(16,5,'2026-12-07 11:29:20','2026-12-07 13:35:34',5000.00,2439.29,0.00,5000.00,0.00,2439.29,2439.29,0.00,'closed');
/*!40000 ALTER TABLE `cashier_shifts` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `daily_inventory_logs`
--

DROP TABLE IF EXISTS `daily_inventory_logs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `daily_inventory_logs` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `report_date` date NOT NULL,
  `inventory_item_id` int(11) NOT NULL,
  `item_name` varchar(255) NOT NULL,
  `unit` varchar(50) DEFAULT NULL,
  `beginning_stock` decimal(10,2) DEFAULT 0.00,
  `deliveries_in` decimal(10,2) DEFAULT 0.00,
  `waste_out` decimal(10,2) DEFAULT 0.00,
  `used_qty` decimal(10,2) DEFAULT 0.00,
  `transfer_out` decimal(10,2) DEFAULT 0.00,
  `rejects` decimal(10,2) DEFAULT 0.00,
  `minimum` decimal(10,2) DEFAULT 0.00,
  `expected_ending` decimal(10,2) GENERATED ALWAYS AS (`beginning_stock` + `deliveries_in` - `waste_out` - `used_qty`) STORED,
  `actual_count` decimal(10,2) DEFAULT 0.00,
  `difference` decimal(10,2) GENERATED ALWAYS AS (`actual_count` - `expected_ending`) STORED,
  `ira_match` varchar(10) GENERATED ALWAYS AS (case when `difference` = 0 then 'Match' else 'Check' end) STORED,
  `updated_at` timestamp NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `unique_daily_item` (`report_date`,`inventory_item_id`)
) ENGINE=InnoDB AUTO_INCREMENT=47 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `daily_inventory_logs`
--

LOCK TABLES `daily_inventory_logs` WRITE;
/*!40000 ALTER TABLE `daily_inventory_logs` DISABLE KEYS */;
INSERT INTO `daily_inventory_logs` VALUES
(1,'2026-12-02',65,'Adobo Rice','serving',10.00,0.00,0.00,0.00,0.00,0.00,5.00,10.00,NULL,NULL,'Check','2026-12-07 17:59:23'),
(2,'2026-12-02',27,'Agahan Burger Patty','Serving',10.00,0.00,0.00,0.00,0.00,0.00,5.00,10.00,NULL,NULL,'Check','2026-12-07 17:59:23'),
(3,'2026-12-02',1,'Agapita Bun','pc',10.00,0.00,0.00,0.00,0.00,0.00,5.00,10.00,NULL,NULL,'Check','2026-12-07 17:59:23'),
(4,'2026-12-02',64,'Agapita Clubhouse Sandwich','serving',10.00,0.00,0.00,0.00,0.00,0.00,5.00,10.00,NULL,NULL,'Check','2026-12-07 17:59:23'),
(5,'2026-12-02',59,'Agapita Express Cold Brew','serving',10.00,0.00,0.00,0.00,0.00,0.00,5.00,10.00,NULL,NULL,'Check','2026-12-07 17:59:23'),
(6,'2026-12-02',2,'Almond Croissant','pc',10.00,0.00,0.00,0.00,0.00,0.00,5.00,10.00,NULL,NULL,'Check','2026-12-07 17:59:23'),
(7,'2026-12-02',19,'Almond Milk','',10.00,0.00,0.00,0.00,0.00,0.00,5.00,10.00,NULL,NULL,'Check','2026-12-07 17:59:23'),
(8,'2026-12-02',62,'Americano','serving',10.00,0.00,0.00,0.00,0.00,0.00,5.00,10.00,NULL,NULL,'Check','2026-12-07 17:59:23'),
(9,'2026-12-02',28,'Bagnet','Serving',10.00,0.00,0.00,0.00,0.00,0.00,5.00,10.00,NULL,NULL,'Check','2026-12-07 17:59:23'),
(10,'2026-12-02',3,'Banana Bread','loaf',10.00,0.00,0.00,0.00,0.00,0.00,5.00,10.00,NULL,NULL,'Check','2026-12-07 17:59:23'),
(11,'2026-12-02',29,'Bangus','pcs',10.00,0.00,0.00,0.00,0.00,0.00,5.00,10.00,NULL,NULL,'Check','2026-12-07 17:59:23'),
(12,'2026-12-02',4,'Banoffee Cheesecake','Slice',10.00,0.00,0.00,0.00,0.00,0.00,5.00,10.00,NULL,NULL,'Check','2026-12-07 17:59:23'),
(13,'2026-12-02',63,'Barley with Lemon and Cucumber','serving',10.00,0.00,0.00,0.00,0.00,0.00,5.00,10.00,NULL,NULL,'Check','2026-12-07 17:59:23'),
(14,'2026-12-02',5,'Blueberry Cheesecake','Slice',10.00,0.00,0.00,0.00,0.00,0.00,5.00,10.00,NULL,NULL,'Check','2026-12-07 17:59:23'),
(15,'2026-12-02',26,'Bottled Water','pc',10.00,0.00,0.00,0.00,0.00,0.00,5.00,10.00,NULL,NULL,'Check','2026-12-07 17:59:23'),
(16,'2026-12-02',6,'Brownie','pc',10.00,0.00,0.00,0.00,0.00,0.00,5.00,10.00,NULL,NULL,'Check','2026-12-07 17:59:23'),
(17,'2026-12-02',30,'Burger Buns','Serving',10.00,0.00,0.00,0.00,0.00,0.00,5.00,10.00,NULL,NULL,'Check','2026-12-07 17:59:23'),
(18,'2026-12-02',7,'Carrot Cake','Slice',10.00,0.00,0.00,0.00,0.00,0.00,5.00,10.00,NULL,NULL,'Check','2026-12-07 17:59:23'),
(19,'2026-12-02',8,'Cheesy Toasty','pc',10.00,0.00,0.00,0.00,0.00,0.00,5.00,10.00,NULL,NULL,'Check','2026-12-07 17:59:23'),
(20,'2026-12-02',31,'Chicken Tenders','Serving',10.00,0.00,0.00,0.00,0.00,0.00,5.00,10.00,NULL,NULL,'Check','2026-12-07 17:59:23'),
(21,'2026-12-02',9,'Cinnamon','pc',10.00,0.00,0.00,0.00,0.00,0.00,5.00,10.00,NULL,NULL,'Check','2026-12-07 17:59:23'),
(22,'2026-12-02',32,'Classic Burger Patty','Serving',10.00,0.00,0.00,0.00,0.00,0.00,5.00,10.00,NULL,NULL,'Check','2026-12-07 17:59:23'),
(23,'2026-12-02',22,'Coke Regular','pc',10.00,0.00,0.00,0.00,0.00,0.00,5.00,10.00,NULL,NULL,'Check','2026-12-07 17:59:23'),
(24,'2026-12-02',23,'Coke Zero','pc',10.00,0.00,0.00,0.00,0.00,0.00,5.00,10.00,NULL,NULL,'Check','2026-12-07 17:59:23'),
(25,'2026-12-02',10,'Cookie','pc',10.00,0.00,0.00,0.00,0.00,0.00,5.00,10.00,NULL,NULL,'Check','2026-12-07 17:59:23'),
(26,'2026-12-02',11,'Croissant','pc',10.00,0.00,0.00,0.00,0.00,0.00,5.00,10.00,NULL,NULL,'Check','2026-12-07 17:59:23'),
(27,'2026-12-02',33,'Croissant - Kitchen','Serving',10.00,0.00,0.00,0.00,0.00,0.00,5.00,10.00,NULL,NULL,'Check','2026-12-07 17:59:23'),
(28,'2026-12-02',12,'Ensaymada','pc',10.00,0.00,0.00,0.00,0.00,0.00,5.00,10.00,NULL,NULL,'Check','2026-12-07 17:59:23'),
(29,'2026-12-02',34,'Fanie Chicken','Serving',10.00,0.00,0.00,0.00,0.00,0.00,5.00,10.00,NULL,NULL,'Check','2026-12-07 17:59:23'),
(30,'2026-12-02',35,'Grilled Cheese Toasty','Serving',10.00,0.00,0.00,0.00,0.00,0.00,5.00,10.00,NULL,NULL,'Check','2026-12-07 17:59:23'),
(31,'2026-12-02',13,'Ham and Cheese Croissant','pc',10.00,0.00,0.00,0.00,0.00,0.00,5.00,10.00,NULL,NULL,'Check','2026-12-07 17:59:23'),
(32,'2026-12-02',14,'Heaven and Earth','Slice',10.00,0.00,0.00,0.00,0.00,0.00,5.00,10.00,NULL,NULL,'Check','2026-12-07 17:59:23'),
(33,'2026-12-02',61,'Keto Toasty','pc',10.00,0.00,0.00,0.00,0.00,0.00,5.00,10.00,NULL,NULL,'Check','2026-12-07 17:59:23'),
(34,'2026-12-02',36,'Lasagna','Serving',10.00,0.00,0.00,0.00,0.00,0.00,5.00,10.00,NULL,NULL,'Check','2026-12-07 17:59:23'),
(35,'2026-12-02',20,'Oat Milk','',10.00,0.00,0.00,0.00,0.00,0.00,5.00,10.00,NULL,NULL,'Check','2026-12-07 17:59:23'),
(36,'2026-12-02',60,'Oatmeal Cookie','pc',10.00,0.00,0.00,0.00,0.00,0.00,5.00,10.00,NULL,NULL,'Check','2026-12-07 17:59:23'),
(37,'2026-12-02',37,'Pasta','Serving',10.00,0.00,0.00,0.00,0.00,0.00,5.00,10.00,NULL,NULL,'Check','2026-12-07 17:59:23'),
(38,'2026-12-02',15,'Raisin Bread','loaf',10.00,0.00,0.00,0.00,0.00,0.00,5.00,10.00,NULL,NULL,'Check','2026-12-07 17:59:23'),
(39,'2026-12-02',16,'Red Velvet','Slice',10.00,0.00,0.00,0.00,0.00,0.00,5.00,10.00,NULL,NULL,'Check','2026-12-07 17:59:23'),
(40,'2026-12-02',25,'Royal','pc',10.00,0.00,0.00,0.00,0.00,0.00,5.00,10.00,NULL,NULL,'Check','2026-12-07 17:59:23'),
(41,'2026-12-02',17,'Sourdough','loaf',10.00,0.00,0.00,0.00,0.00,0.00,5.00,10.00,NULL,NULL,'Check','2026-12-07 17:59:23'),
(42,'2026-12-02',38,'Southern Fried Chicken','Serving',10.00,0.00,0.00,0.00,0.00,0.00,5.00,10.00,NULL,NULL,'Check','2026-12-07 17:59:23'),
(43,'2026-12-02',21,'Soy Milk','',10.00,0.00,0.00,0.00,0.00,0.00,5.00,10.00,NULL,NULL,'Check','2026-12-07 17:59:23'),
(44,'2026-12-02',24,'Sprite','pc',10.00,0.00,0.00,0.00,0.00,0.00,5.00,10.00,NULL,NULL,'Check','2026-12-07 17:59:23'),
(45,'2026-12-02',39,'Twice Adobo','Serving',10.00,0.00,0.00,0.00,0.00,0.00,5.00,10.00,NULL,NULL,'Check','2026-12-07 17:59:23'),
(46,'2026-12-02',18,'Ube Macapuno','loaf',10.00,0.00,0.00,0.00,0.00,0.00,5.00,10.00,NULL,NULL,'Check','2026-12-07 17:59:23');
/*!40000 ALTER TABLE `daily_inventory_logs` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `delivery_records`
--

DROP TABLE IF EXISTS `delivery_records`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `delivery_records` (
  `delivery_id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `inventory_id` int(10) unsigned NOT NULL,
  `beginning_inv` decimal(10,2) NOT NULL DEFAULT 0.00,
  `transfer_in` decimal(10,2) NOT NULL DEFAULT 0.00,
  `rejects` decimal(10,2) NOT NULL DEFAULT 0.00,
  `is_beginning_inventory` tinyint(1) NOT NULL DEFAULT 0,
  `status` enum('Confirm','Not Delivered','Partial','New Menu') NOT NULL DEFAULT 'Not Delivered',
  `recorded_by` int(10) unsigned DEFAULT NULL,
  `delivery_date` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`delivery_id`),
  KEY `fk_delivery_inv` (`inventory_id`),
  KEY `fk_delivery_user` (`recorded_by`),
  CONSTRAINT `fk_delivery_inv` FOREIGN KEY (`inventory_id`) REFERENCES `inventory_items` (`inventory_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_delivery_user` FOREIGN KEY (`recorded_by`) REFERENCES `users` (`user_id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=15 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `delivery_records`
--

LOCK TABLES `delivery_records` WRITE;
/*!40000 ALTER TABLE `delivery_records` DISABLE KEYS */;
/*!40000 ALTER TABLE `delivery_records` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `dining_tables`
--

DROP TABLE IF EXISTS `dining_tables`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `dining_tables` (
  `table_id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `table_code` varchar(20) NOT NULL,
  `capacity` int(11) NOT NULL DEFAULT 2,
  `guest_count` int(11) NOT NULL DEFAULT 1,
  `status` enum('available','pending','occupied','reserved') NOT NULL DEFAULT 'available',
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`table_id`),
  UNIQUE KEY `table_code` (`table_code`)
) ENGINE=InnoDB AUTO_INCREMENT=36 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `dining_tables`
--

LOCK TABLES `dining_tables` WRITE;
/*!40000 ALTER TABLE `dining_tables` DISABLE KEYS */;
INSERT INTO `dining_tables` VALUES
(1,'T01',2,1,'available',1,'2026-11-10 01:07:19','2026-11-10 01:07:19'),
(2,'T02',4,1,'available',1,'2026-11-10 01:07:19','2026-11-18 23:00:53'),
(3,'T03',4,1,'available',1,'2026-11-10 01:07:19','2026-11-10 01:07:19'),
(4,'CT01',2,5,'available',1,'2026-11-10 01:17:07','2026-12-07 12:23:44'),
(5,'CT02',2,1,'available',1,'2026-11-10 01:17:07','2026-11-10 01:17:07'),
(6,'D01',2,1,'available',1,'2026-11-10 01:17:07','2026-11-26 01:23:17'),
(7,'D02',2,1,'available',1,'2026-11-10 01:17:07','2026-11-25 23:02:30'),
(8,'D03',2,1,'pending',1,'2026-11-10 01:17:07','2026-11-30 05:43:50'),
(9,'D04',2,1,'pending',1,'2026-11-10 01:17:07','2026-11-26 01:25:33'),
(10,'D05',2,1,'pending',1,'2026-11-10 01:17:07','2026-12-07 12:31:25'),
(11,'D06',2,1,'available',1,'2026-11-10 01:17:07','2026-12-07 13:35:06'),
(12,'HC01',2,1,'available',1,'2026-11-10 01:17:07','2026-11-10 01:17:07'),
(13,'PN01',2,1,'available',1,'2026-11-10 01:17:07','2026-12-07 12:59:43'),
(14,'PNO2',2,1,'available',1,'2026-11-10 01:17:07','2026-12-07 12:59:26'),
(15,'PN03',2,1,'available',1,'2026-11-10 01:17:07','2026-12-07 13:05:42'),
(16,'PSH1',2,1,'available',1,'2026-11-10 01:17:07','2026-11-10 01:17:07'),
(17,'PSH2',2,1,'available',1,'2026-11-10 01:17:07','2026-11-10 01:17:07'),
(18,'PSH3',2,1,'available',1,'2026-11-10 01:17:07','2026-11-10 01:17:07'),
(19,'PSH4',2,1,'available',1,'2026-11-10 01:17:07','2026-11-10 01:17:07'),
(20,'PSH5',2,1,'available',1,'2026-11-10 01:17:07','2026-11-18 23:00:10'),
(21,'PS 16',2,1,'available',1,'2026-11-10 01:17:07','2026-11-10 01:17:07'),
(22,'PSH7',2,1,'available',1,'2026-11-10 01:17:07','2026-11-18 23:01:31'),
(23,'PSH8',2,1,'available',1,'2026-11-10 01:17:07','2026-11-23 00:59:54'),
(24,'PSH9',2,1,'available',1,'2026-11-10 01:17:07','2026-11-10 01:17:07'),
(26,'TO02',2,1,'available',1,'2026-11-10 01:17:07','2026-11-10 01:17:07'),
(27,'TO03',2,1,'available',1,'2026-11-10 01:17:07','2026-11-10 01:17:07'),
(28,'7004',2,1,'available',1,'2026-11-10 01:17:07','2026-11-19 11:59:05'),
(29,'TO05',2,1,'available',1,'2026-11-10 01:17:07','2026-11-10 01:17:07'),
(30,'TO06',2,1,'available',1,'2026-11-10 01:17:07','2026-11-10 01:17:07'),
(31,'TO07',2,1,'available',1,'2026-11-10 01:17:07','2026-11-10 01:17:07'),
(32,'TO08',2,1,'available',1,'2026-11-10 01:17:07','2026-11-10 01:17:07'),
(33,'TO09',2,1,'available',1,'2026-11-10 01:17:07','2026-11-10 01:17:07'),
(34,'TO10',2,1,'available',1,'2026-11-10 01:17:07','2026-11-10 01:17:07');
/*!40000 ALTER TABLE `dining_tables` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `discounts`
--

DROP TABLE IF EXISTS `discounts`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `discounts` (
  `discount_id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `discount_name` varchar(50) NOT NULL,
  `discount_percentage` decimal(5,2) NOT NULL DEFAULT 0.00,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (`discount_id`),
  UNIQUE KEY `discount_name` (`discount_name`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `discounts`
--

LOCK TABLES `discounts` WRITE;
/*!40000 ALTER TABLE `discounts` DISABLE KEYS */;
INSERT INTO `discounts` VALUES
(1,'Student',10.00,1),
(2,'PWD',20.00,1),
(3,'Employee',6.00,1);
/*!40000 ALTER TABLE `discounts` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `inventory_items`
--

DROP TABLE IF EXISTS `inventory_items`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `inventory_items` (
  `inventory_id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `item_name` varchar(150) NOT NULL,
  `inventory_category_id` int(10) unsigned DEFAULT NULL,
  `stock_quantity` decimal(10,2) NOT NULL DEFAULT 0.00,
  `unit` varchar(20) NOT NULL COMMENT 'e.g., kg, pieces, liters',
  `sub_category` enum('Kitchen','Beverage','Cake & Pastry','Burgers & Sandwiches','Rice Meals','Pasta','Appetizers','Soup & Salad','Cakes','Pastries','Breads','Coffee Based','Non-Coffee Based','Others') DEFAULT NULL,
  `main_category_id` int(11) DEFAULT NULL,
  `min_stock` decimal(10,2) NOT NULL DEFAULT 0.00,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `is_beginning_inventory` tinyint(1) NOT NULL DEFAULT 0,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`inventory_id`),
  UNIQUE KEY `item_name` (`item_name`),
  KEY `fk_inventory_category` (`inventory_category_id`),
  KEY `idx_inventory_sub_category` (`sub_category`),
  CONSTRAINT `fk_inventory_category` FOREIGN KEY (`inventory_category_id`) REFERENCES `menu_categories` (`category_id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=66 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `inventory_items`
--

LOCK TABLES `inventory_items` WRITE;
/*!40000 ALTER TABLE `inventory_items` DISABLE KEYS */;
INSERT INTO `inventory_items` VALUES
(1,'Agapita Bun',1,10.00,'pc',NULL,NULL,5.00,1,0,'2026-11-10 01:24:11','2026-12-07 14:28:41'),
(2,'Almond Croissant',1,10.00,'pc',NULL,NULL,5.00,1,0,'2026-11-10 01:24:11','2026-12-07 14:28:41'),
(3,'Banana Bread',1,10.00,'loaf',NULL,NULL,5.00,1,0,'2026-11-10 01:24:11','2026-12-07 14:28:41'),
(4,'Banoffee Cheesecake',1,10.00,'Slice',NULL,NULL,5.00,1,0,'2026-11-10 01:24:11','2026-12-07 14:28:41'),
(5,'Blueberry Cheesecake',1,10.00,'Slice',NULL,NULL,5.00,1,0,'2026-11-10 01:24:11','2026-12-07 14:28:41'),
(6,'Brownie',1,10.00,'pc',NULL,NULL,5.00,1,0,'2026-11-10 01:24:11','2026-12-07 14:28:41'),
(7,'Carrot Cake',1,10.00,'Slice',NULL,NULL,5.00,1,0,'2026-11-10 01:24:11','2026-12-07 14:28:41'),
(8,'Cheesy Toasty',1,10.00,'pc',NULL,NULL,5.00,1,0,'2026-11-10 01:24:11','2026-12-07 14:28:41'),
(9,'Cinnamon',1,10.00,'pc',NULL,NULL,5.00,0,0,'2026-11-10 01:24:11','2026-12-07 18:10:49'),
(10,'Cookie',1,10.00,'pc',NULL,NULL,5.00,1,0,'2026-11-10 01:24:11','2026-12-07 14:28:41'),
(11,'Croissant',1,10.00,'pc',NULL,NULL,5.00,1,0,'2026-11-10 01:24:11','2026-12-07 14:28:41'),
(12,'Ensaymada',1,10.00,'pc',NULL,NULL,5.00,1,0,'2026-11-10 01:24:11','2026-12-07 14:28:41'),
(13,'Ham and Cheese Croissant',1,10.00,'pc',NULL,NULL,5.00,1,0,'2026-11-10 01:24:11','2026-12-07 14:28:41'),
(14,'Heaven and Earth',1,10.00,'Slice',NULL,NULL,5.00,1,0,'2026-11-10 01:24:11','2026-12-07 14:28:41'),
(15,'Raisin Bread',1,10.00,'loaf',NULL,NULL,5.00,1,0,'2026-11-10 01:24:11','2026-12-07 14:28:41'),
(16,'Red Velvet',1,10.00,'Slice',NULL,NULL,5.00,1,0,'2026-11-10 01:24:11','2026-12-07 14:28:41'),
(17,'Sourdough',1,10.00,'loaf',NULL,NULL,5.00,1,0,'2026-11-10 01:24:11','2026-12-07 14:28:41'),
(18,'Ube Macapuno',1,10.00,'loaf',NULL,NULL,5.00,1,0,'2026-11-10 01:24:11','2026-12-07 14:28:41'),
(19,'Almond Milk',2,10.00,'',NULL,NULL,5.00,1,0,'2026-11-10 01:24:11','2026-12-07 14:28:41'),
(20,'Oat Milk',2,10.00,'',NULL,NULL,5.00,1,0,'2026-11-10 01:24:11','2026-12-07 14:28:41'),
(21,'Soy Milk',2,10.00,'',NULL,NULL,5.00,1,0,'2026-11-10 01:24:11','2026-12-07 14:28:41'),
(22,'Coke Regular',2,10.00,'pc',NULL,NULL,5.00,1,0,'2026-11-10 01:24:11','2026-12-07 14:28:41'),
(23,'Coke Zero',2,10.00,'pc',NULL,NULL,5.00,1,0,'2026-11-10 01:24:11','2026-12-07 14:28:41'),
(24,'Sprite',2,10.00,'pc',NULL,NULL,5.00,1,0,'2026-11-10 01:24:11','2026-12-07 14:28:41'),
(25,'Royal',2,10.00,'pc',NULL,NULL,5.00,1,0,'2026-11-10 01:24:11','2026-12-07 14:28:41'),
(26,'Bottled Water',2,10.00,'pc',NULL,NULL,5.00,1,0,'2026-11-10 01:24:11','2026-12-07 14:28:41'),
(27,'Agahan Burger Patty',3,10.00,'Serving',NULL,NULL,5.00,1,0,'2026-11-10 01:24:11','2026-12-07 14:28:41'),
(28,'Bagnet',3,10.00,'Serving',NULL,NULL,5.00,1,0,'2026-11-10 01:24:11','2026-12-07 14:28:41'),
(29,'Bangus',3,10.00,'serving',NULL,NULL,5.00,1,0,'2026-11-10 01:24:11','2026-12-08 03:07:49'),
(30,'Burger Buns',3,10.00,'Serving',NULL,NULL,5.00,1,0,'2026-11-10 01:24:11','2026-12-07 14:28:41'),
(31,'Chicken Tenders',3,10.00,'Serving',NULL,NULL,5.00,1,0,'2026-11-10 01:24:11','2026-12-07 14:28:41'),
(32,'Classic Burger Patty',3,10.00,'Serving',NULL,NULL,5.00,1,0,'2026-11-10 01:24:11','2026-12-07 14:28:41'),
(33,'Croissant - Kitchen',3,10.00,'Serving',NULL,NULL,5.00,1,0,'2026-11-10 01:24:11','2026-12-07 14:28:41'),
(34,'Fanie Chicken',3,10.00,'Serving',NULL,NULL,5.00,1,0,'2026-11-10 01:24:11','2026-12-07 14:28:41'),
(35,'Grilled Cheese Toasty',3,10.00,'Serving',NULL,NULL,5.00,1,0,'2026-11-10 01:24:11','2026-12-07 14:28:41'),
(36,'Lasagna',3,10.00,'Serving',NULL,NULL,5.00,1,0,'2026-11-10 01:24:11','2026-12-07 14:28:41'),
(37,'Pasta',3,10.00,'Serving',NULL,NULL,5.00,1,0,'2026-11-10 01:24:11','2026-12-07 14:28:41'),
(38,'Southern Fried Chicken',3,10.00,'Serving',NULL,NULL,5.00,1,0,'2026-11-10 01:24:11','2026-12-07 14:28:41'),
(39,'Twice Adobo',3,10.00,'Serving',NULL,NULL,5.00,1,0,'2026-11-10 01:24:11','2026-12-07 14:28:41'),
(59,'Agapita Express Cold Brew',2,10.00,'serving',NULL,NULL,5.00,1,0,'2026-11-26 00:52:04','2026-12-07 14:28:41'),
(60,'Oatmeal Cookie',1,10.00,'pc',NULL,NULL,5.00,1,0,'2026-11-26 00:52:04','2026-12-07 14:28:41'),
(61,'Keto Toasty',1,10.00,'pc',NULL,NULL,5.00,1,0,'2026-11-26 00:52:04','2026-12-07 14:28:41'),
(62,'Americano',2,10.00,'serving',NULL,NULL,5.00,1,0,'2026-11-26 00:52:04','2026-12-07 14:28:41'),
(63,'Barley with Lemon and Cucumber',2,10.00,'serving',NULL,NULL,5.00,1,0,'2026-11-26 00:52:04','2026-12-07 14:28:41'),
(64,'Agapita Clubhouse Sandwich',3,10.00,'serving',NULL,NULL,5.00,1,0,'2026-11-26 00:52:04','2026-12-07 14:28:41'),
(65,'Adobo Rice',3,10.00,'Serving',NULL,NULL,5.00,1,0,'2026-11-26 00:52:04','2026-12-08 03:21:29');
/*!40000 ALTER TABLE `inventory_items` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `menu_categories`
--

DROP TABLE IF EXISTS `menu_categories`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `menu_categories` (
  `category_id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `category_name` varchar(100) NOT NULL,
  `parent_id` int(11) DEFAULT NULL,
  `sub_category` enum('Kitchen','Beverage','Cake & Pastry','Burgers & Sandwiches','Rice Meals','Pasta','Appetizers','Soup & Salad','Cakes','Pastries','Breads','Coffee Based','Non-Coffee Based','Others') DEFAULT NULL,
  `description` varchar(255) DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`category_id`),
  UNIQUE KEY `category_name` (`category_name`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `menu_categories`
--

LOCK TABLES `menu_categories` WRITE;
/*!40000 ALTER TABLE `menu_categories` DISABLE KEYS */;
INSERT INTO `menu_categories` VALUES
(1,'Cake & Pastry',NULL,NULL,'Baked goods, slices, and loaves',1,'2026-11-10 01:24:11','2026-11-26 00:52:30'),
(2,'Beverage',NULL,NULL,'Drinks and milks',1,'2026-11-10 01:24:11','2026-11-10 01:24:11'),
(3,'Kitchen',NULL,NULL,'Hot meals and servings',1,'2026-11-10 01:24:11','2026-11-10 01:24:11');
/*!40000 ALTER TABLE `menu_categories` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `menu_item_modifiers`
--

DROP TABLE IF EXISTS `menu_item_modifiers`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `menu_item_modifiers` (
  `mim_id` int(11) NOT NULL AUTO_INCREMENT,
  `menu_item_id` int(10) unsigned NOT NULL,
  `modifier_id` int(11) NOT NULL,
  `modifier_option_id` int(11) DEFAULT NULL,
  `is_required` tinyint(1) NOT NULL DEFAULT 0,
  `required_option_count` int(11) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`mim_id`),
  UNIQUE KEY `unique_item_modifier` (`menu_item_id`,`modifier_id`,`modifier_option_id`),
  KEY `mim_menu_item_id_idx` (`menu_item_id`),
  KEY `mim_modifier_id_idx` (`modifier_id`),
  KEY `fk_mim_opt` (`modifier_option_id`),
  KEY `idx_mim_composite` (`menu_item_id`,`modifier_id`,`modifier_option_id`),
  CONSTRAINT `fk_mim_item` FOREIGN KEY (`menu_item_id`) REFERENCES `menu_items` (`item_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_mim_mod` FOREIGN KEY (`modifier_id`) REFERENCES `modifiers` (`modifier_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_mim_opt` FOREIGN KEY (`modifier_option_id`) REFERENCES `modifier_options` (`modifier_option_id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `menu_item_modifiers`
--

LOCK TABLES `menu_item_modifiers` WRITE;
/*!40000 ALTER TABLE `menu_item_modifiers` DISABLE KEYS */;
/*!40000 ALTER TABLE `menu_item_modifiers` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `menu_items`
--

DROP TABLE IF EXISTS `menu_items`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `menu_items` (
  `item_id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `category_id` int(10) unsigned NOT NULL,
  `item_name` varchar(150) NOT NULL,
  `description` text DEFAULT NULL,
  `price` decimal(10,2) NOT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `stock_quantity` int(11) NOT NULL DEFAULT 50,
  PRIMARY KEY (`item_id`),
  KEY `fk_menu_items_category` (`category_id`),
  CONSTRAINT `fk_menu_items_category` FOREIGN KEY (`category_id`) REFERENCES `menu_categories` (`category_id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=127 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `menu_items`
--

LOCK TABLES `menu_items` WRITE;
/*!40000 ALTER TABLE `menu_items` DISABLE KEYS */;
INSERT INTO `menu_items` VALUES
(1,1,'Agapita Bun','Pastries',85.00,0,'2026-11-10 01:24:11','2026-11-23 08:28:14',10),
(2,1,'Almond Croissant','Pastries',125.00,0,'2026-11-10 01:24:11','2026-11-23 08:28:14',50),
(3,1,'Banana Bread','Breads',180.00,0,'2026-11-10 01:24:11','2026-11-23 08:28:15',50),
(4,1,'Banoffee Cheesecake','Cakes',215.00,0,'2026-11-10 01:24:11','2026-11-23 08:28:16',50),
(5,1,'Blueberry Cheesecake','Cakes',215.00,0,'2026-11-10 01:24:11','2026-11-23 08:28:19',50),
(6,1,'Brownie','Pastries',80.00,0,'2026-11-10 01:24:11','2026-11-23 08:28:23',50),
(7,1,'Carrot Cake','Cakes',195.00,1,'2026-11-10 01:24:11','2026-12-07 18:09:34',50),
(8,1,'Cheesy Toasty','Breads',305.00,0,'2026-11-10 01:24:11','2026-11-23 08:28:28',50),
(9,1,'Cinnamon','Pastries',95.00,0,'2026-11-10 01:24:11','2026-11-23 08:28:28',50),
(10,1,'Cookie','Pastries',120.00,0,'2026-11-10 01:24:11','2026-11-23 08:28:29',50),
(11,1,'Croissant','Pastries',115.00,0,'2026-11-10 01:24:11','2026-11-23 08:28:29',50),
(12,1,'Ensaymada','Pastries',125.00,0,'2026-11-10 01:24:11','2026-11-23 08:28:29',50),
(13,1,'Ham and Cheese Croissant','Pastries',150.00,0,'2026-11-10 01:24:11','2026-11-23 08:28:31',50),
(14,1,'Heaven and Earth','Cakes',185.00,0,'2026-11-10 01:24:11','2026-11-23 08:28:33',50),
(15,1,'Raisin Bread','Breads',240.00,0,'2026-11-10 01:24:11','2026-12-07 18:10:01',50),
(16,1,'Red Velvet','Cakes',195.00,0,'2026-11-10 01:24:11','2026-11-23 08:28:35',50),
(17,1,'Sourdough','Breads',255.00,0,'2026-11-10 01:24:11','2026-11-23 08:28:36',50),
(18,1,'Ube Macapuno','Cakes',85.00,0,'2026-11-10 01:24:11','2026-11-23 08:28:36',50),
(19,2,'Coke Regular','Coffee Based',75.00,1,'2026-11-10 01:24:11','2026-12-07 18:09:48',50),
(20,2,'Coke Zero','Coffee Based',75.00,0,'2026-11-10 01:24:11','2026-11-23 08:28:59',50),
(21,2,'Sprite','Others',65.00,0,'2026-11-10 01:24:11','2026-11-23 08:28:52',50),
(22,2,'Royal','Others',85.00,0,'2026-11-10 01:24:11','2026-11-23 08:28:50',50),
(23,2,'Bottled Water','Others',30.00,0,'2026-11-10 01:24:11','2026-11-23 08:29:01',50),
(24,3,'Bagnet','Rice Meals',365.00,0,'2026-11-10 01:24:11','2026-12-07 18:10:12',50),
(25,3,'Bangus','Rice Meals',440.00,0,'2026-11-10 01:24:11','2026-11-23 08:27:48',50),
(26,3,'Chicken Tenders','Appetizers',260.00,0,'2026-11-10 01:24:11','2026-11-23 08:27:32',50),
(27,3,'Lasagna','Pasta',375.00,0,'2026-11-10 01:24:11','2026-11-23 08:26:37',50),
(28,3,'Pasta','Pasta',330.00,0,'2026-11-10 01:24:11','2026-11-23 08:26:44',50),
(29,3,'Southern Fried Chicken','Rice Meals',320.00,0,'2026-11-10 01:24:11','2026-11-23 08:26:45',50),
(30,3,'Twice Adobo','Rice Meals',400.00,1,'2026-11-10 01:24:11','2026-12-07 18:09:23',50),
(31,2,'Agapita Express Cold Brew','Coffee Based',145.00,0,'2026-11-10 07:11:02','2026-12-07 18:09:51',47),
(32,1,'Carrot Cake (Slice)','Cakes',195.00,0,'2026-11-12 13:50:38','2026-11-23 08:28:27',50),
(33,1,'Carrot Cake (Whole)','Cakes',2190.00,0,'2026-11-12 13:50:38','2026-11-23 08:28:28',50),
(34,1,'Heaven & Earth (Slice)','Cakes',185.00,0,'2026-11-12 13:50:38','2026-11-23 08:28:32',50),
(35,1,'Heaven & Earth (Whole)','Cakes',2010.00,0,'2026-11-12 13:50:38','2026-11-23 08:28:32',50),
(36,1,'Banoffee Cheesecake (Slice)','Cakes',215.00,0,'2026-11-12 13:50:38','2026-11-23 08:28:18',47),
(37,1,'Banoffee Cheesecake (Whole)','Cakes',2110.00,0,'2026-11-12 13:50:38','2026-11-23 08:28:18',50),
(38,1,'Blueberry Cheesecake (Slice)','Cakes',215.00,0,'2026-11-12 13:50:38','2026-11-23 08:28:21',50),
(39,1,'Blueberry Cheesecake (Whole)','Cakes',2110.00,0,'2026-11-12 13:50:38','2026-11-23 08:28:21',50),
(40,1,'Ube Macapuno Cheesecake (Slice)','Cakes',215.00,0,'2026-11-12 13:50:38','2026-11-23 08:28:37',50),
(41,1,'Ube Macapuno Cheesecake (Whole)','Cakes',2110.00,0,'2026-11-12 13:50:38','2026-11-23 08:28:38',50),
(42,1,'Red Velvet (Slice)','Cakes',195.00,0,'2026-11-12 13:50:38','2026-11-23 08:28:35',50),
(43,1,'Red Velvet (Whole)','Cakes',2190.00,0,'2026-11-12 13:50:38','2026-11-23 08:28:36',50),
(44,1,'Cinnamon Roll','Pastries',140.00,0,'2026-11-12 13:50:38','2026-11-23 08:28:29',50),
(45,1,'Oatmeal Cookie','Pastries',120.00,0,'2026-11-12 13:50:38','2026-12-07 18:10:00',50),
(46,1,'Toasty','Breads',175.00,0,'2026-11-12 13:50:38','2026-11-23 08:28:36',50),
(47,1,'Banana Loaf','Breads',270.00,0,'2026-11-12 13:50:38','2026-11-23 08:28:15',0),
(48,1,'Keto Toasty','Breads',350.00,0,'2026-11-12 13:50:38','2026-12-07 18:09:59',50),
(49,1,'Burnt Keto Cheesecake (Slice)','Cakes',280.00,0,'2026-11-12 13:50:38','2026-11-23 08:28:24',50),
(50,1,'Burnt Keto Cheesecake (Whole)','Cakes',3110.00,0,'2026-11-12 13:50:38','2026-11-23 08:28:26',50),
(51,2,'Espresso','Coffee Based',125.00,0,'2026-11-12 13:50:38','2026-11-23 08:28:43',50),
(52,2,'Americano','Coffee Based',175.00,0,'2026-11-12 13:50:38','2026-12-07 18:09:53',44),
(53,2,'Cappuccino','Coffee Based',175.00,0,'2026-11-12 13:50:38','2026-11-23 08:28:58',50),
(54,2,'Latte','Coffee Based',180.00,0,'2026-11-12 13:50:38','2026-11-23 08:28:47',50),
(55,2,'Salted Caramel Latte','Coffee Based',195.00,0,'2026-11-12 13:50:38','2026-11-23 08:28:50',50),
(56,2,'Spanish Latte','Coffee Based',205.00,0,'2026-11-12 13:50:38','2026-11-23 08:28:52',50),
(57,2,'White Mocha','Coffee Based',195.00,0,'2026-11-12 13:50:38','2026-11-23 08:28:55',50),
(58,2,'Mocha','Coffee Based',195.00,0,'2026-11-12 13:50:39','2026-11-23 08:28:48',50),
(59,2,'Caramel Macchiato','Coffee Based',195.00,0,'2026-11-12 13:50:39','2026-11-23 08:28:59',50),
(60,2,'Matcha Espresso Fusion','Coffee Based',205.00,0,'2026-11-12 13:50:39','2026-11-23 08:28:47',50),
(61,2,'Ube Latte','Coffee Based',245.00,0,'2026-11-12 13:50:39','2026-11-23 08:28:54',50),
(62,2,'Sea Salt Latte','Coffee Based',195.00,0,'2026-11-12 13:50:39','2026-11-23 08:28:51',50),
(63,2,'Caramel Frappe','Ice Blended',195.00,0,'2026-11-12 13:50:39','2026-11-23 08:28:58',50),
(64,2,'Chocolate Frappe','Ice Blended',225.00,0,'2026-11-12 13:50:39','2026-11-23 08:28:59',50),
(65,2,'Matcha Cream','Ice Blended',215.00,0,'2026-11-12 13:50:39','2026-11-23 08:28:47',50),
(66,2,'Mocha Frappe','Ice Blended',265.00,0,'2026-11-12 13:50:39','2026-11-23 08:28:48',50),
(67,2,'Strawberry Frappe','Ice Blended',260.00,0,'2026-11-12 13:50:39','2026-11-23 08:28:54',50),
(68,2,'Silang Slush','Ice Blended',225.00,0,'2026-11-12 13:50:39','2026-11-23 08:28:51',50),
(69,2,'Ube Fiesta','Ice Blended',245.00,0,'2026-11-12 13:50:39','2026-11-23 08:28:54',50),
(70,2,'Watermelon Shake','Ice Blended',235.00,0,'2026-11-12 13:50:39','2026-11-23 08:28:55',50),
(71,2,'Ripe Mango Shake','Ice Blended',235.00,0,'2026-11-12 13:50:39','2026-11-23 08:28:49',50),
(72,2,'Matcha Latte','Coffee Based',190.00,0,'2026-11-12 13:50:39','2026-11-23 08:28:48',50),
(73,2,'Passion Fruit Black Tea','Others',190.00,0,'2026-11-12 13:50:39','2026-11-23 08:28:49',50),
(74,2,'Strawberry Black Tea','Others',185.00,0,'2026-11-12 13:50:39','2026-11-23 08:28:52',50),
(75,2,'Chocolate','Coffee Based',150.00,0,'2026-11-12 13:50:39','2026-11-23 08:28:59',50),
(76,2,'Ground/Whole Coffee Beans (250g)','Others',400.00,0,'2026-11-12 13:50:39','2026-11-23 08:28:44',50),
(77,2,'Soda','Others',65.00,0,'2026-11-12 13:50:39','2026-11-23 08:28:52',50),
(78,2,'Keto Cafe Latte (Almond Milk)','Keto & Low-Carb Drinks',230.00,0,'2026-11-12 13:50:39','2026-11-23 08:28:44',50),
(79,2,'Keto Cafe Latte (Heavy Cream)','Keto & Low-Carb Drinks',250.00,0,'2026-11-12 13:50:39','2026-11-23 08:28:44',50),
(80,2,'Keto Cappuccino (Almond Milk)','Keto & Low-Carb Drinks',225.00,0,'2026-11-12 13:50:39','2026-11-23 08:28:44',50),
(81,2,'Keto Cappuccino (Heavy Cream)','Keto & Low-Carb Drinks',250.00,0,'2026-11-12 13:50:39','2026-11-23 08:28:45',50),
(82,2,'Barley with Lemon and Cucumber','Keto & Low-Carb Drinks',230.00,0,'2026-11-12 13:50:39','2026-12-07 18:09:54',50),
(83,2,'Rite N Lite','Keto & Low-Carb Drinks',90.00,0,'2026-11-12 13:50:39','2026-11-23 08:28:49',50),
(84,3,'Omelette and Toast','Burgers & Sandwiches',190.00,0,'2026-11-12 13:50:39','2026-11-23 08:26:44',50),
(85,3,'Agahan Burger','Burgers & Sandwiches',370.00,0,'2026-11-12 13:50:39','2026-12-07 18:10:06',50),
(86,3,'Longganisa Burger','Burgers & Sandwiches',380.00,0,'2026-11-12 13:50:39','2026-11-23 08:26:39',50),
(87,3,'Classic Cheese Burger','Burgers & Sandwiches',360.00,0,'2026-11-12 13:50:39','2026-11-23 08:27:32',50),
(88,3,'Agapita Clubhouse Sandwich','Burgers & Sandwiches',355.00,0,'2026-11-12 13:50:39','2026-12-07 18:10:08',50),
(89,3,'Fanie Chicken Sandwich','Burgers & Sandwiches',460.00,0,'2026-11-12 13:50:39','2026-11-23 08:27:45',50),
(90,3,'Spicy Fanie Chicken Sandwich','Burgers & Sandwiches',500.00,0,'2026-11-12 13:50:39','2026-11-23 08:26:35',50),
(91,3,'Grilled Cheese Sandwich','Burgers & Sandwiches',390.00,0,'2026-11-12 13:50:39','2026-11-23 08:27:46',50),
(92,3,'Grilled Chicken','Burgers & Sandwiches',410.00,0,'2026-11-12 13:50:39','2026-11-23 08:27:30',50),
(93,3,'Caesar Croissant','Burgers & Sandwiches',360.00,0,'2026-11-12 13:50:39','2026-11-23 08:27:51',50),
(94,3,'Bagnet Aglio Olio','Pasta',310.00,0,'2026-11-12 13:50:39','2026-11-23 08:27:48',40),
(95,3,'Tuna Aglio Olio','Pasta',360.00,0,'2026-11-12 13:50:39','2026-11-23 08:26:46',50),
(96,3,'Spaghetti and Meatballs','Pasta',330.00,0,'2026-11-12 13:50:39','2026-11-23 08:26:45',50),
(97,3,'Chicken Alfredo','Pasta',320.00,0,'2026-11-12 13:50:39','2026-11-23 08:27:52',50),
(98,3,'Garden Salad','Soup & Salad',185.00,0,'2026-11-12 13:50:39','2026-11-23 08:27:45',50),
(99,3,'Caesar Salad','Soup & Salad',185.00,0,'2026-11-12 13:50:39','2026-11-23 08:27:51',50),
(100,3,'Tomato Soup','Soup & Salad',130.00,0,'2026-11-12 13:50:39','2026-11-23 08:26:38',50),
(101,3,'Mushroom Soup','Soup & Salad',130.00,0,'2026-11-12 13:50:39','2026-11-23 08:26:43',50),
(102,3,'Honey Garlic Chicken','Rice Meals',330.00,0,'2026-11-12 13:50:39','2026-11-23 08:26:47',50),
(103,3,'Housemade Longanisa','Rice Meals',330.00,0,'2026-11-12 13:50:39','2026-11-23 08:26:48',50),
(104,3,'Bangus Belly','Rice Meals',440.00,0,'2026-11-12 13:50:39','2026-11-23 08:27:49',0),
(105,3,'Beef Tapa Flakes','Rice Meals',370.00,0,'2026-11-12 13:50:39','2026-11-23 08:27:51',50),
(106,3,'Beef Caldereta','Rice Meals',385.00,0,'2026-11-12 13:50:39','2026-11-23 08:27:50',50),
(107,3,'Mariano\'s Breakfast','Rice Meals',460.00,0,'2026-11-12 13:50:39','2026-11-23 08:27:29',50),
(108,3,'Chicken Pastil','Rice Meals',330.00,0,'2026-11-12 13:50:39','2026-11-23 08:27:32',50),
(109,3,'Onion Rings','Appetizers',310.00,0,'2026-11-12 13:50:39','2026-11-23 08:26:44',50),
(110,3,'Potato Wedges','Appetizers',210.00,0,'2026-11-12 13:50:39','2026-11-23 08:26:45',50),
(111,3,'Egg','Add-Ons & Extras',30.00,0,'2026-11-12 13:50:39','2026-12-07 18:10:13',50),
(112,3,'Keto Garlic Bread','Burgers & Sandwiches',405.00,0,'2026-11-12 13:50:39','2026-11-23 08:26:54',50),
(113,3,'Garlic Bread','Add-Ons & Extras',30.00,0,'2026-11-12 13:50:39','2026-11-23 08:27:45',50),
(114,3,'Garlic Rice','Add-Ons & Extras',40.00,0,'2026-11-12 13:50:39','2026-11-23 08:27:46',50),
(115,3,'Steamed Rice','Add-Ons & Extras',30.00,0,'2026-11-12 13:50:39','2026-11-23 08:26:46',50),
(116,3,'Shirataki Rice','Add-Ons & Extras',80.00,0,'2026-11-12 13:50:39','2026-11-23 08:26:45',50),
(117,3,'Adobo Rice','Add-Ons & Extras',45.00,0,'2026-11-12 13:50:39','2026-12-07 18:10:05',0),
(118,3,'Coleslaw','Add-Ons & Extras',30.00,0,'2026-11-12 13:50:39','2026-11-23 08:27:32',50),
(119,3,'Dilis','Add-Ons & Extras',30.00,0,'2026-11-12 13:50:39','2026-12-07 18:10:10',50),
(120,3,'Keto Agapita Clubhouse','Burgers & Sandwiches',485.00,0,'2026-11-12 13:50:39','2026-11-23 08:26:49',50),
(121,3,'Keto Bagnet Aglio Olio','Burgers & Sandwiches',150.00,0,'2026-11-12 13:50:39','2026-11-23 08:27:19',50),
(122,3,'Keto Tuna Aglio Olio','Burgers & Sandwiches',350.00,0,'2026-11-12 13:50:39','2026-11-23 08:27:28',50),
(123,3,'Keto Burger Steak','Rice Meals',510.00,0,'2026-11-12 13:50:39','2026-11-23 08:26:53',50),
(124,3,'Keto Bagnet','Rice Meals',405.00,0,'2026-11-12 13:50:39','2026-11-23 08:26:49',50),
(125,3,'Keto Pan Fried Bangus','Rice Meals',460.00,0,'2026-11-12 13:50:39','2026-11-23 08:26:56',50),
(126,3,'Keto Mariano\'s Breakfast','Rice Meals',525.00,0,'2026-11-12 13:50:39','2026-11-23 08:26:55',50);
/*!40000 ALTER TABLE `menu_items` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `modifier_options`
--

DROP TABLE IF EXISTS `modifier_options`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `modifier_options` (
  `modifier_option_id` int(11) NOT NULL AUTO_INCREMENT,
  `modifier_id` int(11) NOT NULL,
  `option_name` varchar(100) NOT NULL,
  `price_delta` decimal(10,2) NOT NULL DEFAULT 0.00,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`modifier_option_id`),
  KEY `modifier_id_idx` (`modifier_id`),
  KEY `idx_options_active` (`is_active`),
  CONSTRAINT `fk_mo_modifier` FOREIGN KEY (`modifier_id`) REFERENCES `modifiers` (`modifier_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `modifier_options`
--

LOCK TABLES `modifier_options` WRITE;
/*!40000 ALTER TABLE `modifier_options` DISABLE KEYS */;
/*!40000 ALTER TABLE `modifier_options` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `modifiers`
--

DROP TABLE IF EXISTS `modifiers`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `modifiers` (
  `modifier_id` int(11) NOT NULL AUTO_INCREMENT,
  `modifier_name` varchar(100) NOT NULL,
  `selection_type` enum('single','multiple') NOT NULL DEFAULT 'single',
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`modifier_id`),
  UNIQUE KEY `modifier_name_active` (`modifier_name`,`is_active`),
  KEY `idx_modifiers_active` (`is_active`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `modifiers`
--

LOCK TABLES `modifiers` WRITE;
/*!40000 ALTER TABLE `modifiers` DISABLE KEYS */;
/*!40000 ALTER TABLE `modifiers` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `order_item_modifiers`
--

DROP TABLE IF EXISTS `order_item_modifiers`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `order_item_modifiers` (
  `oim_id` int(11) NOT NULL AUTO_INCREMENT,
  `order_id` int(10) unsigned NOT NULL,
  `item_id` int(10) unsigned NOT NULL,
  `modifier_id` int(11) DEFAULT NULL,
  `modifier_option_id` int(11) DEFAULT NULL,
  `option_name_snapshot` varchar(255) NOT NULL,
  `price_delta_snapshot` decimal(10,2) NOT NULL DEFAULT 0.00,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`oim_id`),
  KEY `oim_order_id_idx` (`order_id`),
  KEY `oim_item_id_idx` (`item_id`),
  KEY `idx_oim_composite` (`order_id`,`item_id`,`modifier_option_id`),
  CONSTRAINT `fk_oim_item` FOREIGN KEY (`item_id`) REFERENCES `menu_items` (`item_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_oim_order` FOREIGN KEY (`order_id`) REFERENCES `orders` (`order_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `order_item_modifiers`
--

LOCK TABLES `order_item_modifiers` WRITE;
/*!40000 ALTER TABLE `order_item_modifiers` DISABLE KEYS */;
/*!40000 ALTER TABLE `order_item_modifiers` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `order_items`
--

DROP TABLE IF EXISTS `order_items`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `order_items` (
  `order_item_id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `order_id` int(10) unsigned NOT NULL,
  `item_id` int(10) unsigned DEFAULT NULL,
  `item_name_snapshot` varchar(150) NOT NULL COMMENT 'Keeps item name even if menu changes',
  `quantity` int(11) NOT NULL DEFAULT 1,
  `price_snapshot` decimal(10,2) NOT NULL COMMENT 'Keeps price at the time of order',
  `subtotal` decimal(12,2) NOT NULL,
  PRIMARY KEY (`order_item_id`),
  KEY `fk_order_items_order` (`order_id`),
  KEY `fk_order_items_menu` (`item_id`),
  CONSTRAINT `fk_order_items_menu` FOREIGN KEY (`item_id`) REFERENCES `menu_items` (`item_id`) ON DELETE SET NULL,
  CONSTRAINT `fk_order_items_order` FOREIGN KEY (`order_id`) REFERENCES `orders` (`order_id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=86 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `order_items`
--

LOCK TABLES `order_items` WRITE;
/*!40000 ALTER TABLE `order_items` DISABLE KEYS */;
INSERT INTO `order_items` VALUES
(3,3,31,'Agapita Express Cold Brew',2,145.00,290.00),
(4,12,31,'Agapita Express Cold Brew',2,145.00,290.00),
(5,13,31,'Agapita Express Cold Brew',2,145.00,290.00),
(12,20,104,'Bangus Belly',5,440.00,2200.00),
(13,20,4,'Banoffee Cheesecake',1,215.00,215.00),
(14,21,105,'Beef Tapa Flakes',5,370.00,1850.00),
(15,22,52,'Americano',6,175.00,1050.00),
(16,23,5,'Blueberry Cheesecake',4,215.00,860.00),
(17,23,52,'Americano',16,175.00,2800.00),
(18,24,2,'Almond Croissant',3,125.00,375.00),
(19,25,104,'Bangus Belly',50,440.00,22000.00),
(20,26,104,'Bangus Belly',50,440.00,22000.00),
(21,27,25,'Bangus',10,440.00,4400.00),
(22,28,24,'Bagnet',3,365.00,1095.00),
(23,29,5,'Blueberry Cheesecake',1,215.00,215.00),
(24,30,47,'Banana Loaf',50,270.00,13500.00),
(28,33,4,'Banoffee Cheesecake',4,215.00,860.00),
(29,34,36,'Banoffee Cheesecake (Slice)',3,215.00,645.00),
(30,35,117,'Adobo Rice',50,45.00,2250.00),
(31,36,31,'Agapita Express Cold Brew',1,145.00,145.00),
(32,31,52,'Americano',6,175.00,1050.00),
(33,37,52,'Americano',6,175.00,1050.00),
(35,38,88,'Agapita Clubhouse Sandwich',1,355.00,355.00),
(36,38,15,'Raisin Bread',1,240.00,240.00),
(37,38,45,'Oatmeal Cookie',1,120.00,120.00),
(38,38,82,'Barley with Lemon and Cucumber',1,230.00,230.00),
(39,38,48,'Keto Toasty',1,350.00,350.00),
(40,39,52,'Americano',3,175.00,525.00),
(41,40,52,'Americano',5,175.00,875.00),
(44,32,24,'Bagnet',3,365.00,1095.00),
(45,32,52,'Americano',5,175.00,875.00),
(46,41,24,'Bagnet',3,365.00,1095.00),
(47,41,52,'Americano',5,175.00,875.00),
(49,42,15,'Raisin Bread',9,240.00,2160.00),
(50,42,45,'Oatmeal Cookie',9,120.00,1080.00),
(51,43,15,'Raisin Bread',9,240.00,2160.00),
(52,43,45,'Oatmeal Cookie',9,120.00,1080.00),
(53,44,24,'Bagnet',1,365.00,365.00),
(54,45,52,'Americano',16,175.00,2800.00),
(55,46,52,'Americano',9,175.00,1575.00),
(56,47,31,'Agapita Express Cold Brew',7,145.00,1015.00),
(57,48,82,'Barley with Lemon and Cucumber',2,230.00,460.00),
(58,49,31,'Agapita Express Cold Brew',31,145.00,4495.00),
(73,55,31,'Agapita Express Cold Brew',3,145.00,435.00),
(74,56,31,'Agapita Express Cold Brew',3,145.00,435.00),
(76,58,31,'Agapita Express Cold Brew',1,145.00,145.00),
(79,57,31,'Agapita Express Cold Brew',2,145.00,290.00),
(82,59,31,'Agapita Express Cold Brew',2,145.00,290.00),
(83,60,24,'Bagnet',2,365.00,730.00),
(85,61,24,'Bagnet',2,365.00,730.00);
/*!40000 ALTER TABLE `order_items` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `orders`
--

DROP TABLE IF EXISTS `orders`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `orders` (
  `order_id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `order_type` enum('Dine-in','Takeout') NOT NULL DEFAULT 'Dine-in',
  `table_id` int(10) unsigned DEFAULT NULL,
  `user_id` int(10) unsigned DEFAULT NULL COMMENT 'Cashier who processed the order',
  `total_amount` decimal(12,2) NOT NULL DEFAULT 0.00,
  `subtotal` decimal(12,2) NOT NULL DEFAULT 0.00,
  `discount_amount` decimal(12,2) NOT NULL DEFAULT 0.00,
  `net_amount` decimal(12,2) NOT NULL DEFAULT 0.00,
  `vat_amount` decimal(12,2) NOT NULL DEFAULT 0.00,
  `service_charge` decimal(12,2) NOT NULL DEFAULT 0.00,
  `guest_count` int(11) NOT NULL DEFAULT 1,
  `shift_id` int(10) unsigned DEFAULT NULL,
  `voided_at` timestamp NULL DEFAULT NULL,
  `void_reason` varchar(255) DEFAULT NULL,
  `status` enum('pending','completed','cancelled') NOT NULL DEFAULT 'pending',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `payment_method` varchar(50) DEFAULT 'cash',
  `payment_type` varchar(50) DEFAULT 'cash',
  PRIMARY KEY (`order_id`),
  KEY `fk_orders_table` (`table_id`),
  KEY `fk_orders_user` (`user_id`),
  KEY `idx_orders_shift` (`shift_id`),
  KEY `idx_orders_created_at` (`created_at`),
  KEY `idx_orders_status` (`status`),
  CONSTRAINT `fk_orders_shift` FOREIGN KEY (`shift_id`) REFERENCES `cashier_shifts` (`shift_id`) ON DELETE SET NULL,
  CONSTRAINT `fk_orders_table` FOREIGN KEY (`table_id`) REFERENCES `dining_tables` (`table_id`) ON DELETE SET NULL,
  CONSTRAINT `fk_orders_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=62 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `orders`
--

LOCK TABLES `orders` WRITE;
/*!40000 ALTER TABLE `orders` DISABLE KEYS */;
INSERT INTO `orders` VALUES
(3,'',NULL,4,290.00,0.00,0.00,0.00,0.00,0.00,1,NULL,NULL,NULL,'completed','2026-11-10 07:15:28','2026-11-10 07:15:28','cash','cash'),
(12,'Dine-in',NULL,4,290.00,0.00,0.00,0.00,0.00,0.00,1,NULL,NULL,NULL,'cancelled','2026-11-10 07:31:57','2026-11-10 07:41:58','cash','cash'),
(13,'Dine-in',NULL,6,290.00,0.00,0.00,0.00,0.00,0.00,1,NULL,NULL,NULL,'completed','2026-11-10 08:13:13','2026-11-10 08:13:13','cash','cash'),
(20,'Dine-in',20,5,2415.00,0.00,0.00,0.00,0.00,0.00,1,NULL,NULL,NULL,'completed','2026-11-18 23:00:10','2026-11-18 23:00:10','cash','cash'),
(21,'Dine-in',23,5,1850.00,0.00,0.00,0.00,0.00,0.00,1,NULL,NULL,NULL,'completed','2026-11-18 23:00:35','2026-11-18 23:00:35','card','card'),
(22,'Dine-in',2,5,1050.00,0.00,0.00,0.00,0.00,0.00,1,NULL,NULL,NULL,'completed','2026-11-18 23:00:53','2026-11-18 23:00:53','e_wallet','e_wallet'),
(23,'Dine-in',22,5,3660.00,0.00,0.00,0.00,0.00,0.00,1,NULL,NULL,NULL,'completed','2026-11-18 23:01:31','2026-11-18 23:01:31','cash','cash'),
(24,'Dine-in',8,5,375.00,0.00,0.00,0.00,0.00,0.00,1,NULL,NULL,NULL,'completed','2026-11-19 03:15:50','2026-11-19 03:15:50','cash','cash'),
(25,'Dine-in',9,5,22000.00,0.00,0.00,0.00,0.00,0.00,1,NULL,NULL,NULL,'completed','2026-11-19 06:18:41','2026-11-19 06:18:41','cash','cash'),
(26,'Dine-in',7,5,22000.00,0.00,0.00,0.00,0.00,0.00,1,NULL,NULL,NULL,'completed','2026-11-19 09:16:00','2026-11-19 09:16:00','cash','cash'),
(27,'Dine-in',28,5,4400.00,0.00,0.00,0.00,0.00,0.00,1,NULL,NULL,NULL,'completed','2026-11-19 11:59:02','2026-11-19 11:59:02','cash','cash'),
(28,'Dine-in',8,5,1095.00,0.00,0.00,0.00,0.00,0.00,1,NULL,NULL,NULL,'completed','2026-11-19 23:50:01','2026-11-19 23:50:01','cash','cash'),
(29,'Dine-in',23,4,215.00,0.00,0.00,0.00,0.00,0.00,1,NULL,NULL,NULL,'completed','2026-11-23 00:52:45','2026-11-23 00:52:45','cash','cash'),
(30,'Dine-in',7,4,13500.00,0.00,0.00,0.00,0.00,0.00,1,NULL,NULL,NULL,'completed','2026-11-23 02:08:55','2026-11-23 02:08:55','cash','cash'),
(31,'Dine-in',8,4,1050.00,0.00,0.00,0.00,0.00,0.00,1,NULL,NULL,NULL,'pending','2026-11-23 02:17:01','2026-11-23 02:17:01','cash','cash'),
(32,'Dine-in',6,4,1970.00,0.00,0.00,0.00,0.00,0.00,1,NULL,NULL,NULL,'pending','2026-11-23 02:30:23','2026-11-26 01:22:47','cash','cash'),
(33,'Dine-in',7,4,860.00,0.00,0.00,0.00,0.00,0.00,1,NULL,NULL,NULL,'completed','2026-11-23 02:30:41','2026-11-23 02:30:41','cash','cash'),
(34,'Dine-in',8,4,645.00,0.00,0.00,0.00,0.00,0.00,1,NULL,NULL,NULL,'completed','2026-11-23 02:36:11','2026-11-23 02:36:11','cash','cash'),
(35,'Dine-in',9,4,2250.00,0.00,0.00,0.00,0.00,0.00,1,NULL,NULL,NULL,'completed','2026-11-23 08:34:59','2026-11-23 08:34:59','cash','cash'),
(36,'Dine-in',8,5,145.00,0.00,0.00,0.00,0.00,0.00,1,NULL,NULL,NULL,'completed','2026-11-25 23:03:07','2026-11-25 23:03:07','cash','cash'),
(37,'Dine-in',8,4,1050.00,0.00,0.00,0.00,0.00,0.00,1,NULL,NULL,NULL,'completed','2026-11-26 01:14:57','2026-11-26 01:14:57','card','card'),
(38,'Dine-in',8,4,1295.00,0.00,0.00,0.00,0.00,0.00,1,NULL,NULL,NULL,'completed','2026-11-26 01:15:44','2026-11-26 01:15:45','cash','cash'),
(39,'Dine-in',9,4,525.00,0.00,0.00,0.00,0.00,0.00,1,NULL,NULL,NULL,'completed','2026-11-26 01:16:34','2026-11-26 01:16:34','cash','cash'),
(40,'Dine-in',9,4,875.00,0.00,0.00,0.00,0.00,0.00,1,NULL,NULL,NULL,'completed','2026-11-26 01:19:15','2026-11-26 01:19:15','cash','cash'),
(41,'Dine-in',6,4,1970.00,0.00,0.00,0.00,0.00,0.00,1,NULL,NULL,NULL,'completed','2026-11-26 01:23:17','2026-11-26 01:23:17','cash','cash'),
(42,'Dine-in',8,4,3240.00,0.00,0.00,0.00,0.00,0.00,1,NULL,NULL,NULL,'pending','2026-11-26 01:24:44','2026-11-26 01:24:58','cash','cash'),
(43,'Dine-in',8,4,3240.00,0.00,0.00,0.00,0.00,0.00,1,NULL,NULL,NULL,'completed','2026-11-26 01:25:02','2026-11-26 01:25:02','card','card'),
(44,'Dine-in',9,4,365.00,0.00,0.00,0.00,0.00,0.00,1,NULL,NULL,NULL,'pending','2026-11-26 01:25:33','2026-11-26 01:25:33','cash','cash'),
(45,'Dine-in',8,4,2800.00,0.00,0.00,0.00,0.00,0.00,1,NULL,NULL,NULL,'completed','2026-11-26 01:29:19','2026-11-26 01:29:19','cash','cash'),
(46,'Dine-in',8,4,1575.00,0.00,0.00,0.00,0.00,0.00,1,NULL,NULL,NULL,'completed','2026-11-27 01:30:30','2026-11-27 01:30:30','cash','cash'),
(47,'Dine-in',8,5,1015.00,0.00,0.00,0.00,0.00,0.00,1,NULL,NULL,NULL,'completed','2026-11-30 05:37:16','2026-11-30 05:37:16','cash','cash'),
(48,'Dine-in',8,5,460.00,0.00,0.00,0.00,0.00,0.00,1,NULL,NULL,NULL,'pending','2026-11-30 05:43:50','2026-11-30 05:43:50','cash','cash'),
(49,'Dine-in',7,4,4495.00,0.00,0.00,0.00,0.00,0.00,1,NULL,NULL,NULL,'completed','2026-11-30 05:54:55','2026-11-30 05:54:55','cash','cash'),
(55,'Dine-in',10,5,458.30,435.00,0.00,388.39,46.61,23.30,4,16,NULL,NULL,'completed','2026-12-07 12:28:42','2026-12-07 12:31:08','cash','cash'),
(56,'Dine-in',10,5,458.30,435.00,0.00,388.39,46.61,23.30,1,16,NULL,NULL,'pending','2026-12-07 12:31:25','2026-12-07 12:31:25','cash','cash'),
(57,'Dine-in',13,5,290.00,290.00,0.00,258.93,31.07,0.00,4,16,NULL,NULL,'completed','2026-12-07 12:49:11','2026-12-07 12:59:43','cash','cash'),
(58,'Dine-in',15,5,152.77,145.00,0.00,129.46,15.54,7.77,2,16,NULL,NULL,'completed','2026-12-07 12:50:01','2026-12-07 13:05:42','cash','cash'),
(59,'Dine-in',NULL,5,305.54,290.00,0.00,258.93,31.07,15.54,1,16,NULL,NULL,'pending','2026-12-07 12:58:43','2026-12-07 12:58:43','cash','cash'),
(60,'Dine-in',14,5,769.11,730.00,0.00,651.79,78.21,39.11,3,16,NULL,NULL,'completed','2026-12-07 12:59:06','2026-12-07 12:59:26','cash','cash'),
(61,'Dine-in',11,5,769.11,730.00,0.00,651.79,78.21,39.11,8,16,NULL,NULL,'completed','2026-12-07 13:07:27','2026-12-07 13:35:06','cash','cash');
/*!40000 ALTER TABLE `orders` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `payments`
--

DROP TABLE IF EXISTS `payments`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `payments` (
  `payment_id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `order_id` int(10) unsigned NOT NULL,
  `amount_paid` decimal(12,2) NOT NULL,
  `tendered_amount` decimal(12,2) NOT NULL DEFAULT 0.00,
  `change_amount` decimal(12,2) NOT NULL DEFAULT 0.00,
  `received_by` int(10) unsigned DEFAULT NULL,
  `payment_method` enum('cash','card','e_wallet') NOT NULL DEFAULT 'cash',
  `payment_date` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`payment_id`),
  KEY `fk_payments_order` (`order_id`),
  KEY `idx_payments_payment_date` (`payment_date`),
  KEY `fk_payments_received_by` (`received_by`),
  CONSTRAINT `fk_payments_order` FOREIGN KEY (`order_id`) REFERENCES `orders` (`order_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_payments_received_by` FOREIGN KEY (`received_by`) REFERENCES `users` (`user_id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=39 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `payments`
--

LOCK TABLES `payments` WRITE;
/*!40000 ALTER TABLE `payments` DISABLE KEYS */;
INSERT INTO `payments` VALUES
(6,20,2415.00,0.00,0.00,NULL,'cash','2026-11-18 23:00:10'),
(7,21,1850.00,0.00,0.00,NULL,'card','2026-11-18 23:00:35'),
(8,22,1050.00,0.00,0.00,NULL,'e_wallet','2026-11-18 23:00:53'),
(9,23,3660.00,0.00,0.00,NULL,'cash','2026-11-18 23:01:31'),
(10,24,375.00,0.00,0.00,NULL,'cash','2026-11-19 03:15:50'),
(11,25,22000.00,0.00,0.00,NULL,'cash','2026-11-19 06:18:41'),
(12,26,22000.00,0.00,0.00,NULL,'cash','2026-11-19 09:16:00'),
(13,27,4400.00,0.00,0.00,NULL,'cash','2026-11-19 11:59:02'),
(14,28,1095.00,0.00,0.00,NULL,'cash','2026-11-19 23:50:01'),
(15,29,215.00,0.00,0.00,NULL,'cash','2026-11-23 00:52:45'),
(16,30,13500.00,0.00,0.00,NULL,'cash','2026-11-23 02:08:55'),
(17,33,860.00,0.00,0.00,NULL,'cash','2026-11-23 02:30:41'),
(18,34,645.00,0.00,0.00,NULL,'cash','2026-11-23 02:36:11'),
(19,35,2250.00,0.00,0.00,NULL,'cash','2026-11-23 08:34:59'),
(20,36,145.00,0.00,0.00,NULL,'cash','2026-11-25 23:03:07'),
(21,37,1050.00,0.00,0.00,NULL,'card','2026-11-26 01:14:57'),
(22,38,1295.00,0.00,0.00,NULL,'cash','2026-11-26 01:15:45'),
(23,39,525.00,0.00,0.00,NULL,'cash','2026-11-26 01:16:34'),
(24,40,875.00,0.00,0.00,NULL,'cash','2026-11-26 01:19:15'),
(25,41,1970.00,0.00,0.00,NULL,'cash','2026-11-26 01:23:17'),
(26,43,3240.00,0.00,0.00,NULL,'card','2026-11-26 01:25:02'),
(27,45,2800.00,0.00,0.00,NULL,'cash','2026-11-26 01:29:19'),
(28,46,1575.00,0.00,0.00,NULL,'cash','2026-11-27 01:30:30'),
(29,47,1015.00,0.00,0.00,NULL,'cash','2026-11-30 05:37:16'),
(30,49,4495.00,0.00,0.00,NULL,'cash','2026-11-30 05:54:55'),
(34,55,458.30,0.00,0.00,NULL,'cash','2026-12-07 12:31:08'),
(35,60,769.11,0.00,0.00,NULL,'cash','2026-12-07 12:59:26'),
(36,57,290.00,0.00,0.00,NULL,'cash','2026-12-07 12:59:43'),
(37,58,152.77,0.00,0.00,NULL,'cash','2026-12-07 13:05:42'),
(38,61,769.11,0.00,0.00,NULL,'cash','2026-12-07 13:35:06');
/*!40000 ALTER TABLE `payments` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `permissions`
--

DROP TABLE IF EXISTS `permissions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `permissions` (
  `permission_name` varchar(50) NOT NULL,
  `description` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`permission_name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `permissions`
--

LOCK TABLES `permissions` WRITE;
/*!40000 ALTER TABLE `permissions` DISABLE KEYS */;
INSERT INTO `permissions` VALUES
('breakage.record','Can record breakage'),
('create_order','Can ring up new orders (ID 4)'),
('manage_inventory','Can add or edit inventory items (ID 8)'),
('manage_menu','Can add/edit categories and menu items (ID 11)'),
('manage_roles','Modify role assignments (ID 2)'),
('manage_users','Add, edit, or remove users (ID 1)'),
('process_payment','Can receive and process payments (ID 5)'),
('stock_in','Can record incoming stock (ID 9)'),
('stock_out','Can record stock deductions/waste (ID 10)'),
('system_settings','Can modify core system settings (ID 14)'),
('view_audit_logs','Can view system activity logs (ID 13)'),
('view_inventory','Can see current stock levels (ID 7)'),
('view_menu','Can view the POS menu (ID 3)'),
('view_reports','Can view basic sales and stock reports (ID 12)'),
('void_order','Can cancel or void an order (ID 6)'),
('waste.record','Can record waste');
/*!40000 ALTER TABLE `permissions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `receipts`
--

DROP TABLE IF EXISTS `receipts`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `receipts` (
  `receipt_id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `order_id` int(10) unsigned NOT NULL,
  `receipt_number` varchar(50) NOT NULL,
  `subtotal` decimal(12,2) NOT NULL DEFAULT 0.00,
  `discount_amount` decimal(12,2) NOT NULL DEFAULT 0.00,
  `tax_amount` decimal(12,2) NOT NULL DEFAULT 0.00,
  `total_amount` decimal(12,2) NOT NULL DEFAULT 0.00,
  `amount_tendered` decimal(12,2) NOT NULL DEFAULT 0.00,
  `change_amount` decimal(12,2) NOT NULL DEFAULT 0.00,
  `payment_method` enum('cash','card','e_wallet','bank_transfer') NOT NULL DEFAULT 'cash',
  `cashier_name_snapshot` varchar(100) NOT NULL COMMENT 'Preserves cashier name even if user is later deleted',
  `issued_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`receipt_id`),
  UNIQUE KEY `receipt_number` (`receipt_number`),
  KEY `fk_receipts_order` (`order_id`),
  KEY `idx_receipts_issued_at` (`issued_at`),
  CONSTRAINT `fk_receipts_order` FOREIGN KEY (`order_id`) REFERENCES `orders` (`order_id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=37 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `receipts`
--

LOCK TABLES `receipts` WRITE;
/*!40000 ALTER TABLE `receipts` DISABLE KEYS */;
INSERT INTO `receipts` VALUES
(6,20,'RCP-20261119-00020',2415.00,0.00,0.00,2415.00,5000.00,2585.00,'cash',' ','2026-11-18 23:00:10'),
(7,21,'RCP-20261119-00021',1850.00,0.00,0.00,1850.00,1665.00,0.00,'card',' ','2026-11-18 23:00:35'),
(8,22,'RCP-20261119-00022',1050.00,0.00,0.00,1050.00,1050.00,0.00,'e_wallet',' ','2026-11-18 23:00:53'),
(9,23,'RCP-20261119-00023',3660.00,0.00,0.00,3660.00,10000000.00,9996340.00,'cash',' ','2026-11-18 23:01:31'),
(10,24,'RCP-20261119-00024',375.00,0.00,0.00,375.00,500.00,125.00,'cash',' ','2026-11-19 03:15:50'),
(11,25,'RCP-20261119-00025',22000.00,0.00,0.00,22000.00,50000.00,28000.00,'cash',' ','2026-11-19 06:18:41'),
(12,26,'RCP-20261119-00026',22000.00,0.00,0.00,22000.00,22000.00,0.00,'cash',' ','2026-11-19 09:16:00'),
(13,27,'RCP-20261119-00027',4400.00,0.00,0.00,4400.00,5000.00,600.00,'cash',' ','2026-11-19 11:59:02'),
(14,28,'RCP-20261120-00028',1095.00,0.00,0.00,1095.00,1100.00,5.00,'cash',' ','2026-11-19 23:50:01'),
(15,29,'RCP-20261123-00029',215.00,0.00,0.00,215.00,300.00,85.00,'cash',' ','2026-11-23 00:52:45'),
(16,30,'RCP-20261123-00030',13500.00,0.00,0.00,13500.00,13500.00,0.00,'cash',' ','2026-11-23 02:08:55'),
(17,33,'RCP-20261123-00033',860.00,0.00,0.00,860.00,860.00,0.00,'cash',' ','2026-11-23 02:30:41'),
(18,34,'RCP-20261123-00034',645.00,0.00,0.00,645.00,645.00,0.00,'cash',' ','2026-11-23 02:36:11'),
(19,35,'RCP-20261123-00035',2250.00,0.00,0.00,2250.00,2250.00,0.00,'cash',' ','2026-11-23 08:34:59'),
(20,36,'RCP-20261126-00036',145.00,0.00,0.00,145.00,145.00,0.00,'cash',' ','2026-11-25 23:03:07'),
(21,37,'RCP-20261126-00037',1050.00,0.00,0.00,1050.00,1050.00,0.00,'card',' ','2026-11-26 01:14:57'),
(22,38,'RCP-20261126-00038',1295.00,0.00,0.00,1295.00,1295.00,0.00,'cash',' ','2026-11-26 01:15:45'),
(23,39,'RCP-20261126-00039',525.00,0.00,0.00,525.00,525.00,0.00,'cash',' ','2026-11-26 01:16:34'),
(24,40,'RCP-20261126-00040',875.00,0.00,0.00,875.00,875.00,0.00,'cash',' ','2026-11-26 01:19:15'),
(25,41,'RCP-20261126-00041',1970.00,0.00,0.00,1970.00,1970.00,0.00,'cash',' ','2026-11-26 01:23:17'),
(26,43,'RCP-20261126-00043',3240.00,0.00,0.00,3240.00,3240.00,0.00,'card',' ','2026-11-26 01:25:02'),
(27,45,'RCP-20261126-00045',2800.00,0.00,0.00,2800.00,2800.00,0.00,'cash',' ','2026-11-26 01:29:19'),
(28,46,'RCP-20261127-00046',1575.00,0.00,0.00,1575.00,1575.00,0.00,'cash',' ','2026-11-27 01:30:30'),
(29,47,'RCP-20261130-00047',1015.00,0.00,0.00,1015.00,1015.00,0.00,'cash',' ','2026-11-30 05:37:16'),
(30,49,'RCP-20261130-00049',4495.00,0.00,0.00,4495.00,4495.00,0.00,'cash',' ','2026-11-30 05:54:55'),
(32,55,'RCP-20261207-00055',435.00,0.00,46.61,458.30,458.30,0.00,'cash',' ','2026-12-07 12:31:08'),
(33,60,'RCP-20261207-00060',730.00,0.00,78.21,769.11,769.11,0.00,'cash',' ','2026-12-07 12:59:26'),
(34,57,'RCP-20261207-00057',290.00,0.00,31.07,290.00,305.54,15.54,'cash',' ','2026-12-07 12:59:43'),
(35,58,'RCP-20261207-00058',145.00,0.00,15.54,152.77,152.77,0.00,'cash',' ','2026-12-07 13:05:42'),
(36,61,'RCP-20261207-00061',730.00,0.00,78.21,769.11,769.11,0.00,'cash',' ','2026-12-07 13:35:06');
/*!40000 ALTER TABLE `receipts` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `recipe_ingredients`
--

DROP TABLE IF EXISTS `recipe_ingredients`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `recipe_ingredients` (
  `recipe_ingredient_id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `menu_item_id` int(10) unsigned NOT NULL,
  `inventory_item_id` int(10) unsigned NOT NULL,
  `quantity_required` decimal(10,3) NOT NULL DEFAULT 1.000,
  `unit` varchar(20) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`recipe_ingredient_id`),
  UNIQUE KEY `uk_menu_inventory` (`menu_item_id`,`inventory_item_id`),
  KEY `idx_menu_item` (`menu_item_id`),
  KEY `idx_inventory_item` (`inventory_item_id`)
) ENGINE=InnoDB AUTO_INCREMENT=38 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `recipe_ingredients`
--

LOCK TABLES `recipe_ingredients` WRITE;
/*!40000 ALTER TABLE `recipe_ingredients` DISABLE KEYS */;
INSERT INTO `recipe_ingredients` VALUES
(1,1,1,1.000,NULL,'2026-11-17 23:50:46','2026-11-17 23:50:46'),
(2,2,2,1.000,NULL,'2026-11-17 23:50:46','2026-11-17 23:50:46'),
(3,3,3,1.000,NULL,'2026-11-17 23:50:46','2026-11-17 23:50:46'),
(4,4,4,1.000,NULL,'2026-11-17 23:50:46','2026-11-17 23:50:46'),
(5,5,5,1.000,NULL,'2026-11-17 23:50:46','2026-11-17 23:50:46'),
(6,6,6,1.000,NULL,'2026-11-17 23:50:46','2026-11-17 23:50:46'),
(7,7,7,1.000,NULL,'2026-11-17 23:50:46','2026-11-17 23:50:46'),
(8,8,8,1.000,NULL,'2026-11-17 23:50:46','2026-11-17 23:50:46'),
(9,9,9,1.000,NULL,'2026-11-17 23:50:46','2026-11-17 23:50:46'),
(10,10,10,1.000,NULL,'2026-11-17 23:50:46','2026-11-17 23:50:46'),
(11,11,11,1.000,NULL,'2026-11-17 23:50:46','2026-11-17 23:50:46'),
(12,12,12,1.000,NULL,'2026-11-17 23:50:46','2026-11-17 23:50:46'),
(13,13,13,1.000,NULL,'2026-11-17 23:50:46','2026-11-17 23:50:46'),
(14,14,14,1.000,NULL,'2026-11-17 23:50:46','2026-11-17 23:50:46'),
(15,15,15,1.000,NULL,'2026-11-17 23:50:46','2026-11-17 23:50:46'),
(16,16,16,1.000,NULL,'2026-11-17 23:50:46','2026-11-17 23:50:46'),
(17,17,17,1.000,NULL,'2026-11-17 23:50:46','2026-11-17 23:50:46'),
(18,18,18,1.000,NULL,'2026-11-17 23:50:46','2026-11-17 23:50:46'),
(19,19,22,1.000,NULL,'2026-11-17 23:50:46','2026-11-17 23:50:46'),
(20,20,23,1.000,NULL,'2026-11-17 23:50:46','2026-11-17 23:50:46'),
(21,21,24,1.000,NULL,'2026-11-17 23:50:46','2026-11-17 23:50:46'),
(22,22,25,1.000,NULL,'2026-11-17 23:50:46','2026-11-17 23:50:46'),
(23,23,26,1.000,NULL,'2026-11-17 23:50:46','2026-11-17 23:50:46'),
(24,24,28,1.000,NULL,'2026-11-17 23:50:46','2026-11-17 23:50:46'),
(25,25,29,1.000,NULL,'2026-11-17 23:50:46','2026-11-17 23:50:46'),
(26,26,31,1.000,NULL,'2026-11-17 23:50:46','2026-11-17 23:50:46'),
(27,27,36,1.000,NULL,'2026-11-17 23:50:46','2026-11-17 23:50:46'),
(28,28,37,1.000,NULL,'2026-11-17 23:50:46','2026-11-17 23:50:46'),
(29,29,38,1.000,NULL,'2026-11-17 23:50:46','2026-11-17 23:50:46'),
(30,30,39,1.000,NULL,'2026-11-17 23:50:46','2026-11-17 23:50:46'),
(31,31,59,1.000,'serving','2026-11-26 00:52:24','2026-11-26 00:52:24'),
(32,45,60,1.000,'pc','2026-11-26 00:52:24','2026-11-26 00:52:24'),
(33,48,61,1.000,'pc','2026-11-26 00:52:24','2026-11-26 00:52:24'),
(34,52,62,1.000,'serving','2026-11-26 00:52:24','2026-11-26 00:52:24'),
(35,82,63,1.000,'serving','2026-11-26 00:52:24','2026-11-26 00:52:24'),
(36,88,64,1.000,'serving','2026-11-26 00:52:24','2026-11-26 00:52:24'),
(37,117,65,1.000,'serving','2026-11-26 00:52:24','2026-11-26 00:52:24');
/*!40000 ALTER TABLE `recipe_ingredients` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `role_permissions`
--

DROP TABLE IF EXISTS `role_permissions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `role_permissions` (
  `role_name` varchar(50) NOT NULL,
  `permission_name` varchar(50) NOT NULL,
  PRIMARY KEY (`role_name`,`permission_name`),
  KEY `fk_rp_perm` (`permission_name`),
  CONSTRAINT `fk_rp_perm` FOREIGN KEY (`permission_name`) REFERENCES `permissions` (`permission_name`) ON DELETE CASCADE,
  CONSTRAINT `fk_rp_role` FOREIGN KEY (`role_name`) REFERENCES `roles` (`role_name`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `role_permissions`
--

LOCK TABLES `role_permissions` WRITE;
/*!40000 ALTER TABLE `role_permissions` DISABLE KEYS */;
INSERT INTO `role_permissions` VALUES
('Admin','breakage.record'),
('Admin','create_order'),
('Admin','manage_inventory'),
('Admin','manage_menu'),
('Admin','manage_roles'),
('Admin','manage_users'),
('Admin','process_payment'),
('Admin','stock_in'),
('Admin','stock_out'),
('Admin','system_settings'),
('Admin','view_audit_logs'),
('Admin','view_inventory'),
('Admin','view_menu'),
('Admin','view_reports'),
('Admin','void_order'),
('Admin','waste.record'),
('Cashier','create_order'),
('Cashier','process_payment'),
('Cashier','view_menu'),
('Inventory Staff','manage_inventory'),
('Inventory Staff','manage_menu'),
('Inventory Staff','stock_in'),
('Inventory Staff','stock_out'),
('Inventory Staff','view_inventory'),
('Inventory Staff','view_reports'),
('Manager','create_order'),
('Manager','manage_inventory'),
('Manager','manage_menu'),
('Manager','process_payment'),
('Manager','stock_in'),
('Manager','stock_out'),
('Manager','view_audit_logs'),
('Manager','view_inventory'),
('Manager','view_menu'),
('Manager','view_reports'),
('Manager','void_order');
/*!40000 ALTER TABLE `role_permissions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `roles`
--

DROP TABLE IF EXISTS `roles`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `roles` (
  `role_id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `role_name` varchar(50) NOT NULL,
  `description` varchar(255) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`role_id`),
  UNIQUE KEY `role_name` (`role_name`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `roles`
--

LOCK TABLES `roles` WRITE;
/*!40000 ALTER TABLE `roles` DISABLE KEYS */;
INSERT INTO `roles` VALUES
(1,'Admin','Full access to system and reporting','2026-11-10 01:07:19','2026-11-10 01:07:19'),
(2,'Cashier','Handles orders and payments','2026-11-10 01:07:19','2026-11-10 01:07:19'),
(3,'Inventory Staff','Manages stock and supplies','2026-11-10 01:07:19','2026-11-10 01:07:19'),
(4,'Manager','Operational oversight and reporting','2026-11-10 01:32:36','2026-11-10 01:32:36');
/*!40000 ALTER TABLE `roles` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `staff_breakage_records`
--

DROP TABLE IF EXISTS `staff_breakage_records`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `staff_breakage_records` (
  `breakage_id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `inventory_id` int(10) unsigned DEFAULT NULL,
  `item_name` varchar(150) DEFAULT NULL,
  `user_id` int(10) unsigned DEFAULT NULL,
  `quantity` decimal(10,2) NOT NULL,
  `description` text NOT NULL,
  `staff_id` int(11) DEFAULT NULL,
  `recorded_by` int(11) DEFAULT NULL,
  `unit_cost` decimal(10,2) DEFAULT 0.00,
  `reported_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `voided_at` timestamp NULL DEFAULT NULL,
  `void_reason` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`breakage_id`),
  KEY `fk_breakage_inventory` (`inventory_id`),
  KEY `fk_breakage_user` (`user_id`),
  CONSTRAINT `fk_breakage_inventory` FOREIGN KEY (`inventory_id`) REFERENCES `inventory_items` (`inventory_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_breakage_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=28 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `staff_breakage_records`
--

LOCK TABLES `staff_breakage_records` WRITE;
/*!40000 ALTER TABLE `staff_breakage_records` DISABLE KEYS */;
/*!40000 ALTER TABLE `staff_breakage_records` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Temporary table structure for view `stock_alerts`
--

DROP TABLE IF EXISTS `stock_alerts`;
/*!50001 DROP VIEW IF EXISTS `stock_alerts`*/;
SET @saved_cs_client     = @@character_set_client;
SET character_set_client = utf8mb4;
/*!50001 CREATE VIEW `stock_alerts` AS SELECT
 NULL AS `ITEM_LIST`,
 NULL AS `UOM`,
 NULL AS `MIN_STOCK`,
 NULL AS `CURRENT_QTY`,
 NULL AS `STATUS`,
 NULL AS `ACTION`,
 NULL AS `SEVERITY` */;
SET character_set_client = @saved_cs_client;

--
-- Table structure for table `stock_movements`
--

DROP TABLE IF EXISTS `stock_movements`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `stock_movements` (
  `movement_id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `inventory_id` int(10) unsigned NOT NULL,
  `user_id` int(10) unsigned DEFAULT NULL,
  `order_id` int(10) unsigned DEFAULT NULL,
  `movement_type` enum('stock_in','stock_out','waste','adjustment') NOT NULL,
  `quantity_changed` decimal(10,2) NOT NULL,
  `remarks` varchar(255) DEFAULT NULL,
  `movement_date` timestamp NOT NULL DEFAULT current_timestamp(),
  `is_reversal` tinyint(1) NOT NULL DEFAULT 0 COMMENT '1 = stock reversal from order cancellation',
  PRIMARY KEY (`movement_id`),
  KEY `fk_stock_movements_inv` (`inventory_id`),
  KEY `fk_stock_movements_user` (`user_id`),
  KEY `idx_order_id` (`order_id`),
  CONSTRAINT `fk_stock_movements_inv` FOREIGN KEY (`inventory_id`) REFERENCES `inventory_items` (`inventory_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_stock_movements_order` FOREIGN KEY (`order_id`) REFERENCES `orders` (`order_id`) ON DELETE SET NULL,
  CONSTRAINT `fk_stock_movements_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=94 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `stock_movements`
--

LOCK TABLES `stock_movements` WRITE;
/*!40000 ALTER TABLE `stock_movements` DISABLE KEYS */;
INSERT INTO `stock_movements` VALUES
(92,65,4,NULL,'stock_in',5.00,'Delivery confirmed (updated)','2026-12-07 18:12:55',0),
(93,65,4,NULL,'stock_out',-5.00,'Delivery deletion reversal','2026-12-08 03:21:29',0);
/*!40000 ALTER TABLE `stock_movements` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `users`
--

DROP TABLE IF EXISTS `users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `users` (
  `user_id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `role_id` int(10) unsigned NOT NULL,
  `first_name` varchar(100) NOT NULL,
  `last_name` varchar(100) NOT NULL,
  `email` varchar(150) DEFAULT NULL,
  `username` varchar(100) DEFAULT NULL,
  `password` varchar(255) NOT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`user_id`),
  UNIQUE KEY `email` (`email`),
  UNIQUE KEY `username` (`username`),
  KEY `fk_users_role` (`role_id`),
  CONSTRAINT `fk_users_role` FOREIGN KEY (`role_id`) REFERENCES `roles` (`role_id`)
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `users`
--

LOCK TABLES `users` WRITE;
/*!40000 ALTER TABLE `users` DISABLE KEYS */;
INSERT INTO `users` VALUES
(4,1,'','','admin@agapita.com','admin','$2y$12$E/x/s35GPJVEkRfMG9gzJu2xoGVdnZ2C.L6R1c2zTIMa41/Dzcn8u',1,'2026-11-10 07:03:57','2026-11-30 00:22:05'),
(5,2,'','','cashier@agapita.com','cashier','$2y$12$rUQv8/0ewrqjy1DzA0m0qeKVBHqa92d/FEs5XMWcf4vZKcD2TwhRC',1,'2026-11-10 07:06:40','2026-11-30 00:22:12'),
(6,1,'','','admin@cafeagapita.com','admin2','$2y$10$f3BeepvyN2d8I.oLCx//ZeIbKAK9C425UfNmrpwchDSd7mY.33ray',1,'2026-11-10 08:06:27','2026-11-12 09:55:44');
/*!40000 ALTER TABLE `users` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `waste_records`
--

DROP TABLE IF EXISTS `waste_records`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `waste_records` (
  `waste_id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `inventory_id` int(10) unsigned NOT NULL,
  `user_id` int(10) unsigned DEFAULT NULL,
  `quantity` decimal(10,2) NOT NULL,
  `reason` varchar(255) NOT NULL,
  `unit_cost` decimal(10,2) DEFAULT NULL,
  `recorded_by` int(11) DEFAULT NULL,
  `recorded_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `voided_at` timestamp NULL DEFAULT NULL,
  `void_reason` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`waste_id`),
  KEY `fk_waste_inventory` (`inventory_id`),
  KEY `fk_waste_user` (`user_id`),
  CONSTRAINT `fk_waste_inventory` FOREIGN KEY (`inventory_id`) REFERENCES `inventory_items` (`inventory_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_waste_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=29 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `waste_records`
--

LOCK TABLES `waste_records` WRITE;
/*!40000 ALTER TABLE `waste_records` DISABLE KEYS */;
/*!40000 ALTER TABLE `waste_records` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Final view structure for view `analytics_daily_sales`
--

/*!50001 DROP VIEW IF EXISTS `analytics_daily_sales`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_general_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`root`@`localhost` SQL SECURITY DEFINER */
/*!50001 VIEW `analytics_daily_sales` AS select cast(`receipts`.`issued_at` as date) AS `sale_date`,count(`receipts`.`receipt_id`) AS `total_transactions`,sum(`receipts`.`total_amount`) AS `total_revenue` from `receipts` group by cast(`receipts`.`issued_at` as date) order by cast(`receipts`.`issued_at` as date) desc */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `analytics_top_items`
--

/*!50001 DROP VIEW IF EXISTS `analytics_top_items`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_general_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`root`@`localhost` SQL SECURITY DEFINER */
/*!50001 VIEW `analytics_top_items` AS select `mi`.`item_name` AS `item_name`,sum(`oi`.`quantity`) AS `total_quantity_sold`,sum(`oi`.`subtotal`) AS `total_revenue_generated` from (`order_items` `oi` join `menu_items` `mi` on(`oi`.`item_id` = `mi`.`item_id`)) group by `mi`.`item_id`,`mi`.`item_name` order by sum(`oi`.`quantity`) desc */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `cashier_duties_log`
--

/*!50001 DROP VIEW IF EXISTS `cashier_duties_log`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_general_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`root`@`localhost` SQL SECURITY DEFINER */
/*!50001 VIEW `cashier_duties_log` AS select date_format(`r`.`issued_at`,'%M %d, %Y') AS `DATE`,`r`.`receipt_number` AS `RECEIPT_NO`,concat(`o`.`order_type`,' Customer') AS `CUSTOMER`,group_concat(`mi`.`item_name` separator ', ') AS `ITEMS`,`r`.`total_amount` AS `TOTAL`,`r`.`payment_method` AS `PAYMENT`,`r`.`cashier_name_snapshot` AS `CASHIER_NAME` from (((`receipts` `r` join `orders` `o` on(`r`.`order_id` = `o`.`order_id`)) join `order_items` `oi` on(`o`.`order_id` = `oi`.`order_id`)) join `menu_items` `mi` on(`oi`.`item_id` = `mi`.`item_id`)) group by `r`.`receipt_id`,`r`.`issued_at`,`r`.`receipt_number`,`o`.`order_type`,`r`.`total_amount`,`r`.`payment_method`,`r`.`cashier_name_snapshot` order by `r`.`issued_at` desc */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `stock_alerts`
--

/*!50001 DROP VIEW IF EXISTS `stock_alerts`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_general_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`root`@`localhost` SQL SECURITY DEFINER */
/*!50001 VIEW `stock_alerts` AS select `i`.`item_name` AS `ITEM_LIST`,`i`.`unit` AS `UOM`,`i`.`min_stock` AS `MIN_STOCK`,`i`.`stock_quantity` AS `CURRENT_QTY`,case when `i`.`stock_quantity` <= 0 then 'Out of Stock' when `i`.`stock_quantity` <= `i`.`min_stock` then 'Low Stock' when `i`.`stock_quantity` <= `i`.`min_stock` * 1.25 then 'Near Min Stock' else 'Normal' end AS `STATUS`,case when `i`.`stock_quantity` <= 0 then 'Request Delivery' when `i`.`stock_quantity` <= `i`.`min_stock` then 'Request Delivery' when `i`.`stock_quantity` <= `i`.`min_stock` * 1.25 then 'Monitor' else 'None' end AS `ACTION`,case when `i`.`stock_quantity` <= 0 then 'red' when `i`.`stock_quantity` <= `i`.`min_stock` then 'orange' when `i`.`stock_quantity` <= `i`.`min_stock` * 1.25 then 'yellow' else 'green' end AS `SEVERITY` from `inventory_items` `i` where `i`.`is_active` = 1 order by case when `i`.`stock_quantity` <= 0 then 'Out of Stock' when `i`.`stock_quantity` <= `i`.`min_stock` then 'Low Stock' when `i`.`stock_quantity` <= `i`.`min_stock` * 1.25 then 'Near Min Stock' else 'Normal' end desc,`i`.`item_name` */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-12-08 11:42:19
