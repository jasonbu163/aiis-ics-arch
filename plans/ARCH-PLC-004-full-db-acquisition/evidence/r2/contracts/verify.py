"""在隔离源码中核对 C1 的合成向量、模型和路由快照，不启动服务。"""
import argparse
import json
import re
import sys
from pathlib import Path

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('root', type=Path, help='contracts/published/http-api 绝对路径')
    if len(sys.argv) == 1:
        parser.print_help()
        return
    root = parser.parse_args().root
    if not __debug__:
        parser.error('禁止使用 -O，校验依赖断言')
    if not root.is_absolute() or not (root / 'plc-facts-v3/vectors.json').is_file():
        parser.error('请指定包含 v3 向量的合同目录绝对路径')

    from fastapi import APIRouter, FastAPI

    from app.plc_facts.api import consumption, v2
    from app.plc_facts.schemas.v2 import CapabilitiesOut, ReceiptV3Out, SampleV3In
    from app.plc_facts.v2_domain import V2Error, parse_sample

    meta = {'$schema': 'https://json-schema.org/draft/2020-12/schema'}


    def read(name):
        return json.loads((root / name).read_text())


    def snapshot(version):
        app = FastAPI(title=f'PLC Facts v{version}', version=str(version))
        router = APIRouter()
        router.routes.extend(route for route in v2.router.routes if ('/v3/' in route.path) == (version == 3))
        app.include_router(router, prefix='/api/v1')
        return app.openapi()


    vectors = read('plc-facts-v3/vectors.json')
    sample = vectors['sample']
    parse_sample(json.dumps(sample).encode(), v3=True)
    CapabilitiesOut.model_validate(vectors['capabilities'])
    for outcome in ('created', 'duplicate'):
        receipt = vectors[outcome]
        ReceiptV3Out.model_validate(receipt)
        assert receipt['data']['outcome'] == outcome
        for key in ('contractVersion', 'instanceId', 'sampleId'):
            assert receipt['data'][key] == sample[key]
    assert len(vectors['invalid']) == 6
    for case in vectors['invalid']:
        try:
            parse_sample(json.dumps(case['sample']).encode(), v3=True)
        except V2Error as error:
            assert case['httpStatus'] == error.status == 422
            assert case['errorCode'] == 'plc_facts_v3.' + error.key.split('.')[-1]
        else:
            raise AssertionError(case['name'])
    print('vectors OK')

    assert read('plc-facts-v3/schema.json') == {**meta, **SampleV3In.model_json_schema(by_alias=True)}
    assert read('plc-facts-v3/openapi.json') == snapshot(3)
    assert read('plc-facts-v2/openapi-full-sample-r1.json') == snapshot(2)
    app = FastAPI()
    app.include_router(consumption.router, prefix='/api/v1')
    consumer = app.openapi()
    assert read('acquisition-consumers-v1/openapi-full-sample-r1.json') == consumer
    definitions = json.dumps(consumer['components']['schemas']).replace('#/components/schemas/', '#/$defs/')
    assert read('acquisition-consumers-v1/schema-full-sample-r1.json') == {**meta, '$defs': json.loads(definitions)}
    print('snapshots OK')

    for suffix in ('.md', '.zh-CN.md'):
        index = (root.parents[1] / ('pw-api-index' + suffix)).read_text()
        rows = re.findall(r'^\| \[.*?\]\((published/.*?\.json)\) \| (\d+) \|', index, re.M)
        operations = set()
        for path, count in rows:
            paths = read(root.parents[1] / path)['paths']
            assert sum(map(len, paths.values())) == int(count)
            for url, methods in paths.items():
                full = url if url.startswith('/api/v1/') else '/api/v1' + url
                operations.update((full, method) for method in methods)
        assert len(rows) == 15 and len(operations) == 102
        assert sum(url.startswith('/api/v1/integration/') for url, _ in operations) == 51
    print('indexes OK')



if __name__ == '__main__':
    main()
