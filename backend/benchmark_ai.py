"""
MailPulse-AI - AI Performance & Latency Benchmark Script
Measures throughput, latency percentiles (P50, P90, P95), and schema validity
for local AI (Ollama) and offline heuristics (Mock).

Usage:
    python benchmark_ai.py --count 50 --provider ollama
    python benchmark_ai.py --count 100 --provider mock
    python benchmark_ai.py --count 500 --provider ollama --model qwen2.5:3b
"""

import os
import sys
import time
import json
import csv
import argparse
import statistics
from datetime import datetime
from typing import List, Dict, Any

# Ensure backend root is on sys.path
CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
if CURRENT_DIR not in sys.path:
    sys.path.insert(0, CURRENT_DIR)

from app.core.config import settings
from app.services.ai_provider import OllamaAIProvider, MockAIProvider, AIProvider

# ─── REALISTIC SYNTHETIC EMAIL DATASET ───────────────────────────────────────
EMAIL_TEMPLATES = [
    {
        "category": "DEADLINE",
        "subject": "Khẩn: Hạn chót nộp báo cáo tiến độ ĐACS2 kỳ 1",
        "sender": "thayhuong@vku.udn.vn",
        "body": "Chào các em sinh viên,\nKhoa yêu cầu tất cả các nhóm nộp báo cáo hoàn thiện ĐACS2 trước 17h00 ngày 30/11/2026. Sau thời gian này hệ thống sẽ tự động đóng và không tiếp nhận thêm bất kỳ bài nộp nào.\nCác bạn vui lòng kiểm tra kỹ mã nguồn và tài liệu đính kèm.\nTrân trọng,\nThầy Hướng",
    },
    {
        "category": "MEETING",
        "subject": "Mời họp: Review kiến trúc hệ thống MailPulse-AI tuần 48",
        "sender": "lead-tech@company.com",
        "body": "Chào team,\nChúng ta sẽ có buổi họp review kiến trúc hệ thống và luồng đồng bộ Gmail qua Google Meet vào lúc 09:30 sáng thứ Năm (ngày 28/11/2026).\nLink cuộc họp: https://meet.google.com/abc-defg-hij.\nVui lòng chuẩn bị sẵn slide demo và số liệu kiểm thử.\nCảm ơn mọi người.",
    },
    {
        "category": "TASK",
        "subject": "Giao nhiệm vụ: Tối ưu hoá câu truy vấn SQL Server và index DB",
        "sender": "pm@mailpulse.io",
        "body": "Hi Khánh,\nTheo kết quả profiling hôm qua, các truy vấn trên bảng EmailAnalysis đang chậm khi số lượng record vượt 10,000.\nBạn vui lòng kiểm tra và đánh index trên trường email_id và created_at trước thứ Sáu tuần này nhé.\nNếu cần hỗ trợ về quyền DB server thì báo mình.",
    },
    {
        "category": "NOTIFICATION",
        "subject": "Thông báo biến động số dư tài khoản thanh toán tại Vietcombank",
        "sender": "no-reply@vietcombank.com.vn",
        "body": "Kính gửi Quý khách, tài khoản 0123456789 biến động +2,500,000 VND lúc 10:15 ngày 27/11/2026. Số dư khả dụng: 15,200,000 VND. Nội dung giao dịch: Nop tien tai quay. Cảm ơn Quý khách đã sử dụng dịch vụ của Vietcombank.",
    },
    {
        "category": "APPROVAL",
        "subject": "Xin phê duyệt ngân sách máy chủ GPU cho cụm AI On-Premise",
        "sender": "devops@company.vn",
        "body": "Kính gửi Ban Giám đốc,\nĐể phục vụ việc triển khai mô hình Ollama phục vụ xử lý email nội bộ, phòng Kỹ thuật kính đề xuất phê duyệt ngân sách mua sắm card đồ họa RTX 4090.\nTổng kinh phí dự toán: 45.000.000 VND.\nKính mong Ban Giám đốc xem xét và phê duyệt trước ngày 05/12 để kịp tiến độ bàn giao dự án.",
    },
    {
        "category": "NEED_REPLY",
        "subject": "Yêu cầu báo giá dịch vụ tích hợp MailPulse cho doanh nghiệp",
        "sender": "contact@partner-corp.vn",
        "body": "Kính gửi ban quản trị MailPulse-AI,\nDoanh nghiệp chúng tôi hiện có 150 nhân sự và đang cần giải pháp tự động lọc email và nhắc hạn chót. Xin vui lòng gửi bảng báo giá chi tiết và thời gian hỗ trợ triển khai giải pháp on-premise.\nRất mong sớm nhận được phản hồi từ quý công ty.\nTrân trọng,\nNguyễn Văn An - Giám đốc Công nghệ.",
    },
    {
        "category": "PROMOTION",
        "subject": "Ưu đãi Black Friday: Giảm 40% gói tài khoản doanh nghiệp",
        "sender": "marketing@saas-tools.com",
        "body": "Chào bạn! Cơ hội nâng cấp hạ tầng số lớn nhất trong năm đã đến. Đăng ký ngay hôm nay để nhận mã giảm giá 40% trọn đời cho tất cả các dịch vụ điện toán đám mây. Chương trình áp dụng đến hết 23h59 ngày mai. Nhấn vào liên kết để nhận ưu đãi ngay!",
    },
    {
        "category": "DEADLINE",
        "subject": "Urgent: Final submission for Project Milestones",
        "sender": "academic@university.edu",
        "body": "Dear all project leads,\nPlease ensure all codebase artifacts, documentation, and benchmark logs are uploaded to the shared repository by Friday, Dec 4th at 23:59 PM.\nLate submissions will receive a 20% penalty. No exceptions without prior written approval.",
    },
]


def generate_test_dataset(count: int) -> List[Dict[str, str]]:
    """Generate `count` sample emails rotating through templates."""
    dataset = []
    num_templates = len(EMAIL_TEMPLATES)
    for i in range(count):
        tpl = EMAIL_TEMPLATES[i % num_templates]
        item = {
            "id": i + 1,
            "expected_category": tpl["category"],
            "subject": f"[{i + 1}/{count}] {tpl['subject']}",
            "sender": tpl["sender"],
            "body": tpl["body"],
        }
        dataset.append(item)
    return dataset


def run_benchmark(count: int, provider_name: str, model_name: str, output_dir: str):
    print("=" * 72)
    print("         MAILPULSE-AI PERFORMANCE & LATENCY BENCHMARK TOOL")
    print("=" * 72)
    print(f" Target sample count : {count} emails")
    print(f" AI Provider         : {provider_name.upper()}")
    if provider_name == "ollama":
        print(f" Ollama Base URL     : {settings.OLLAMA_BASE_URL}")
        print(f" Model Name          : {model_name}")
        provider: AIProvider = OllamaAIProvider(
            base_url=settings.OLLAMA_BASE_URL,
            model_name=model_name,
            timeout=settings.OLLAMA_TIMEOUT_SECONDS,
        )
    else:
        print(f" Model Name          : Rule-based Heuristics (Offline)")
        provider: AIProvider = MockAIProvider()

    print(f" Starting benchmark at: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    print("-" * 72)

    dataset = generate_test_dataset(count)
    results = []
    latencies = []
    valid_schema_count = 0
    mock_output_count = 0

    bench_start_time = time.perf_counter()

    for idx, sample in enumerate(dataset, start=1):
        t0 = time.perf_counter()
        error_msg = None
        output = None

        try:
            output = provider.analyze_email(
                subject=sample["subject"],
                sender=sample["sender"],
                body_text=sample["body"],
            )
            elapsed = time.perf_counter() - t0
            latencies.append(elapsed)

            is_mock = getattr(output, "is_mock", False)
            used_provider = getattr(output, "provider", provider_name)
            if is_mock:
                mock_output_count += 1

            valid_schema_count += 1
            cat = output.primary_category
            conf = output.category_confidence
            act_cnt = len(output.actions)
            dl_cnt = len(output.deadlines)

            # Print concise progress line
            status_indicator = "⚡" if elapsed < 1.0 else ("⏱️ " if elapsed < 5.0 else "⏳")
            print(f"[{idx:>4}/{count}] {status_indicator} {elapsed:>6.2f}s | {used_provider:<13} | {cat:<12} | Conf: {conf:.2f} | Acts: {act_cnt} | DLs: {dl_cnt}")

            results.append({
                "sample_id": sample["id"],
                "subject": sample["subject"],
                "expected_category": sample["expected_category"],
                "actual_category": cat,
                "confidence": round(conf, 4),
                "actions_count": act_cnt,
                "deadlines_count": dl_cnt,
                "latency_seconds": round(elapsed, 4),
                "provider": used_provider,
                "is_mock": is_mock,
                "error": None,
            })

        except Exception as e:
            elapsed = time.perf_counter() - t0
            latencies.append(elapsed)
            error_msg = str(e)
            print(f"[{idx:>4}/{count}] ❌ ERROR ({elapsed:>6.2f}s): {error_msg}")
            results.append({
                "sample_id": sample["id"],
                "subject": sample["subject"],
                "expected_category": sample["expected_category"],
                "actual_category": "ERROR",
                "confidence": 0.0,
                "actions_count": 0,
                "deadlines_count": 0,
                "latency_seconds": round(elapsed, 4),
                "provider": provider_name,
                "is_mock": False,
                "error": error_msg,
            })

    total_wall_time = time.perf_counter() - bench_start_time

    # ─── AGGREGATE CALCULATIONS ──────────────────────────────────────────────
    avg_latency = statistics.mean(latencies) if latencies else 0.0
    min_latency = min(latencies) if latencies else 0.0
    max_latency = max(latencies) if latencies else 0.0
    median_latency = statistics.median(latencies) if latencies else 0.0

    # Calculate percentiles (P90, P95)
    sorted_lats = sorted(latencies)
    p90_latency = sorted_lats[int(len(sorted_lats) * 0.90)] if sorted_lats else 0.0
    p95_latency = sorted_lats[int(len(sorted_lats) * 0.95)] if sorted_lats else 0.0

    throughput_eps = count / total_wall_time if total_wall_time > 0 else 0.0
    throughput_epm = throughput_eps * 60.0
    schema_valid_rate = (valid_schema_count / count) * 100.0 if count > 0 else 0.0
    mock_output_rate = (mock_output_count / count) * 100.0 if count > 0 else 0.0

    # ─── DISPLAY SUMMARY ─────────────────────────────────────────────────────
    print("\n" + "=" * 72)
    print("                      BENCHMARK RESULTS SUMMARY")
    print("=" * 72)
    print(f" Total Emails Tested     : {count}")
    print(f" Total Wall Time         : {total_wall_time:.2f} seconds ({total_wall_time / 60:.2f} minutes)")
    print(f" Average Latency (Avg)   : {avg_latency:.3f} s / email")
    print(f" Median Latency (P50)    : {median_latency:.3f} s / email")
    print(f" 90th Percentile (P90)   : {p90_latency:.3f} s / email")
    print(f" 95th Percentile (P95)   : {p95_latency:.3f} s / email")
    print(f" Min / Max Latency       : {min_latency:.3f} s / {max_latency:.3f} s")
    print(f" Throughput              : {throughput_eps:.2f} emails/sec ({throughput_epm:.1f} emails/min)")
    print(f" Schema Validity Rate    : {schema_valid_rate:.1f}% ({valid_schema_count}/{count})")
    print(f" Mock Output Rate        : {mock_output_rate:.1f}% ({mock_output_count}/{count})")
    print("=" * 72)

    # ─── EXPORT FILES ────────────────────────────────────────────────────────
    os.makedirs(output_dir, exist_ok=True)
    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    prefix = f"benchmark_{provider_name}_{count}_{timestamp}"

    # 1. JSON Export
    json_path = os.path.join(output_dir, f"{prefix}.json")
    summary_data = {
        "metadata": {
            "timestamp": timestamp,
            "provider": provider_name,
            "model": model_name if provider_name == "ollama" else "mock",
            "sample_count": count,
            "total_wall_time_seconds": round(total_wall_time, 3),
        },
        "metrics": {
            "avg_latency_seconds": round(avg_latency, 4),
            "median_latency_seconds": round(median_latency, 4),
            "p90_latency_seconds": round(p90_latency, 4),
            "p95_latency_seconds": round(p95_latency, 4),
            "min_latency_seconds": round(min_latency, 4),
            "max_latency_seconds": round(max_latency, 4),
            "throughput_emails_per_second": round(throughput_eps, 2),
            "throughput_emails_per_minute": round(throughput_epm, 1),
            "schema_validity_percent": round(schema_valid_rate, 2),
            "mock_output_percent": round(mock_output_rate, 2),
        },
        "samples": results,
    }
    with open(json_path, "w", encoding="utf-8") as jf:
        json.dump(summary_data, jf, ensure_ascii=False, indent=2)

    # 2. CSV Export
    csv_path = os.path.join(output_dir, f"{prefix}.csv")
    fieldnames = [
        "sample_id", "subject", "expected_category", "actual_category",
        "confidence", "actions_count", "deadlines_count", "latency_seconds",
        "provider", "is_mock", "error"
    ]
    with open(csv_path, "w", newline="", encoding="utf-8-sig") as cf:
        writer = csv.DictWriter(cf, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(results)

    # 3. Markdown Table for Direct Copy-Paste into Reports
    md_path = os.path.join(output_dir, f"{prefix}_table.md")
    md_content = f"""# Bảng Kết Quả Thực Nghiệm Xử Lý Email (MailPulse-AI)

- **Thời gian thực hiện**: {datetime.now().strftime('%d/%m/%Y %H:%M:%S')}
- **AI Provider**: `{provider_name.upper()}` (Model: `{model_name if provider_name == 'ollama' else 'Heuristic Rules'}`)
- **Quy mô mẫu**: `{count}` email

| Chỉ số đo lường (Metric) | Giá trị thực nghiệm | Ghi chú |
| :--- | :--- | :--- |
| **Tổng số email kiểm thử** | {count} emails | Bộ mẫu phân loại thực tế |
| **Tổng thời gian xử lý** | {total_wall_time:.2f} giây ({total_wall_time / 60:.2f} phút) | Wall-clock time |
| **Độ trễ trung bình (Avg Latency)** | **{avg_latency:.3f} s / email** | Thời gian xử lý 1 thư |
| **Độ trễ trung vị (P50)** | {median_latency:.3f} s / email | 50% số email xử lý dưới mức này |
| **Độ trễ phân vị 90 (P90)** | {p90_latency:.3f} s / email | 90% số email xử lý dưới mức này |
| **Độ trễ phân vị 95 (P95)** | {p95_latency:.3f} s / email | Mức trễ trong trường hợp tải cao |
| **Thông lượng (Throughput)** | **{throughput_epm:.1f} emails/phút** ({throughput_eps:.2f} req/s) | Tốc độ xử lý hàng loạt |
| **Tỉ lệ Schema JSON hợp lệ** | **{schema_valid_rate:.1f}%** ({valid_schema_count}/{count}) | Tuân thủ schema trích xuất |
| **Tỉ lệ đầu ra Mock/Demo** | {mock_output_rate:.1f}% | Provider Mock được chọn rõ ràng; AI thật không âm thầm fallback |

*Tệp dữ liệu chi tiết đã xuất: `{os.path.basename(csv_path)}`*
"""
    with open(md_path, "w", encoding="utf-8") as mf:
        mf.write(md_content)

    print(f"\n📂 Exported report files to `{output_dir}`:")
    print(f"  - JSON Report : {json_path}")
    print(f"  - CSV Raw Data: {csv_path}")
    print(f"  - Markdown Doc: {md_path}")
    print("=" * 72)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="MailPulse-AI AI Performance Benchmark")
    parser.add_argument(
        "--count",
        type=int,
        default=50,
        help="Number of emails to analyze (default: 50, e.g. 50, 100, 500)",
    )
    parser.add_argument(
        "--provider",
        type=str,
        default=settings.AI_PROVIDER,
        choices=["ollama", "mock"],
        help="AI provider to benchmark ('ollama' or 'mock')",
    )
    parser.add_argument(
        "--model",
        type=str,
        default=settings.OLLAMA_MODEL,
        help="Ollama model tag (default: qwen2.5:3b)",
    )
    parser.add_argument(
        "--output-dir",
        type=str,
        default=os.path.join(CURRENT_DIR, "benchmark_results"),
        help="Directory to save benchmark reports",
    )

    args = parser.parse_args()
    run_benchmark(
        count=args.count,
        provider_name=args.provider,
        model_name=args.model,
        output_dir=args.output_dir,
    )
